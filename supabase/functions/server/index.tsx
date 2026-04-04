import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js@2";
import * as kv from "./kv_store.tsx";
import {
  fixFirebaseAccounts,
  parseServiceAccount,
  getUserByEmail,
  updateUserPassword,
  createUser,
  updateFirestoreDocument,
  listFirestoreCollectionIds,
  batchDeleteFirestoreDocuments,
} from "./firebase-auth-admin.ts";
const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-34703121/health", (c) => {
  return c.json({ status: "ok" });
});

// Create single member account
app.post("/make-server-34703121/admin/create-member-account", async (c) => {
  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const body = await c.req.json();
    const { memberId, email, password, memberCode, firstName, lastName } = body;

    if (!email || !password || !memberId) {
      return c.json({ error: 'Missing required fields' }, 400);
    }

    // Create auth user
    const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm since no email server configured
      user_metadata: {
        member_code: memberCode,
        first_name: firstName,
        last_name: lastName,
      },
    });

    if (authError) {
      console.error('Auth creation error:', authError);
      return c.json({ error: authError.message }, 400);
    }

    // Link auth user to member record
    const { error: updateError } = await supabase
      .from('members')
      .update({ 
        auth_user_id: authUser.user.id,
        account_status: 'active',
      })
      .eq('id', memberId);

    if (updateError) {
      console.error('Member update error:', updateError);
      // Auth user created but linking failed - log for manual fix
      return c.json({ 
        warning: 'Account created but linking failed',
        authUserId: authUser.user.id,
      }, 200);
    }

    console.log(`✅ Created account for ${memberCode} (${email})`);
    
    return c.json({ 
      success: true,
      authUserId: authUser.user.id,
      memberId,
    });
  } catch (err: any) {
    console.error('Create account error:', err);
    return c.json({ error: err.message }, 500);
  }
});

// Bulk create member accounts
app.post("/make-server-34703121/admin/bulk-create-accounts", async (c) => {
  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const body = await c.req.json();
    const { memberIds, passwordStrategy = 'member_code' } = body;

    if (!memberIds || !Array.isArray(memberIds) || memberIds.length === 0) {
      return c.json({ error: 'Invalid member IDs' }, 400);
    }

    // Fetch members
    const { data: members, error: fetchError } = await supabase
      .from('members')
      .select('*')
      .in('id', memberIds)
      .is('auth_user_id', null); // Only members without accounts

    if (fetchError) {
      return c.json({ error: fetchError.message }, 400);
    }

    const results = [];

    // Create accounts for each member
    for (const member of members || []) {
      try {
        // Generate password based on strategy
        let password = '';
        switch (passwordStrategy) {
          case 'member_code':
            password = `DPCG@${member.mbr_code}`;
            break;
          case 'mobile':
            const mobile = member.mbr_mobile || '';
            password = `${mobile.slice(-4)}@DPCG`;
            break;
          case 'random':
            password = generateRandomPassword();
            break;
          default:
            password = `DPCG@${member.mbr_code}`;
        }

        // Create auth user
        const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
          email: member.mbr_email,
          password,
          email_confirm: true,
          user_metadata: {
            member_code: member.mbr_code,
            first_name: member.mbr_firstname,
            last_name: member.mbr_lastname,
          },
        });

        if (authError) {
          results.push({
            memberId: member.id,
            memberCode: member.mbr_code,
            email: member.mbr_email,
            status: 'error',
            error: authError.message,
          });
          continue;
        }

        // Link auth user to member
        const { error: updateError } = await supabase
          .from('members')
          .update({ 
            auth_user_id: authUser.user.id,
            account_status: 'active',
          })
          .eq('id', member.id);

        if (updateError) {
          results.push({
            memberId: member.id,
            memberCode: member.mbr_code,
            email: member.mbr_email,
            password,
            status: 'partial',
            warning: 'Account created but linking failed',
            authUserId: authUser.user.id,
          });
        } else {
          results.push({
            memberId: member.id,
            memberCode: member.mbr_code,
            email: member.mbr_email,
            password,
            status: 'success',
            authUserId: authUser.user.id,
          });
        }

        console.log(`✅ Created account for ${member.mbr_code}`);
      } catch (err: any) {
        results.push({
          memberId: member.id,
          memberCode: member.mbr_code,
          email: member.mbr_email,
          status: 'error',
          error: err.message,
        });
      }
    }

    const successCount = results.filter(r => r.status === 'success').length;
    const errorCount = results.filter(r => r.status === 'error').length;

    return c.json({ 
      success: true,
      total: results.length,
      successCount,
      errorCount,
      results,
    });
  } catch (err: any) {
    console.error('Bulk create error:', err);
    return c.json({ error: err.message }, 500);
  }
});

// Helper function to generate random password
function generateRandomPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$';
  let password = '';
  for (let i = 0; i < 10; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}

// Helper function to format date as DDMMYYYY
function formatDateDDMMYYYY(dateString: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}${month}${year}`;
}

// Create all member accounts (one-time bulk operation)
app.post("/make-server-34703121/admin/create-all-accounts", async (c) => {
  try {
    console.log('🚀 Starting bulk account creation for all members...');
    
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    // Fetch all members who don't have auth accounts yet
    const { data: members, error: fetchError } = await supabase
      .from('members')
      .select('id, mbr_code, mbr_firstname, mbr_lastname, mbr_email')
      .is('auth_user_id', null); // Only members without auth accounts

    if (fetchError) {
      console.error('Error fetching members:', fetchError);
      return c.json({ error: fetchError.message }, 400);
    }

    console.log(`📊 Found ${members?.length || 0} members without auth accounts`);

    const results = [];
    let createdCount = 0;
    let skippedCount = 0;
    let errorCount = 0;

    // Process each member
    for (let i = 0; i < (members || []).length; i++) {
      const member = members[i];
      
      try {
        // Generate password: DPCG@MemberCode (simpler format)
        const password = `DPCG@${member.mbr_code}`;

        if (!member.mbr_email || !member.mbr_email.includes('@')) {
          results.push({
            memberCode: member.mbr_code,
            email: member.mbr_email,
            status: 'error',
            error: 'Invalid email address',
          });
          errorCount++;
          continue;
        }

        // Create auth user
        const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
          email: member.mbr_email,
          password,
          email_confirm: true, // Auto-confirm since no email server configured
          user_metadata: {
            member_code: member.mbr_code,
            first_name: member.mbr_firstname,
            last_name: member.mbr_lastname,
          },
        });

        if (authError) {
          // Check if it's "already registered" error
          if (authError.message && authError.message.includes('already been registered')) {
            results.push({
              memberCode: member.mbr_code,
              email: member.mbr_email,
              status: 'skipped',
              reason: 'Account already exists',
            });
            skippedCount++;
            console.log(`⏭️  Skipped ${member.mbr_code} - already has account`);
          } else {
            results.push({
              memberCode: member.mbr_code,
              email: member.mbr_email,
              status: 'error',
              error: authError.message,
            });
            errorCount++;
            console.error(`❌ Error creating ${member.mbr_code}:`, authError.message);
          }
          continue;
        }

        // Link auth user to member record
        const { error: updateError } = await supabase
          .from('members')
          .update({ 
            auth_user_id: authUser.user.id,
            account_status: 'active',
          })
          .eq('id', member.id);

        if (updateError) {
          results.push({
            memberCode: member.mbr_code,
            email: member.mbr_email,
            status: 'partial',
            warning: 'Account created but linking failed',
            authUserId: authUser.user.id,
          });
          errorCount++;
          console.warn(`⚠️  ${member.mbr_code}: Account created but linking failed`);
        } else {
          results.push({
            memberCode: member.mbr_code,
            email: member.mbr_email,
            status: 'success',
          });
          createdCount++;
        }

        // Log progress every 50 members
        if ((i + 1) % 50 === 0) {
          console.log(`📈 Progress: ${i + 1}/${members.length} processed`);
        }

      } catch (err: any) {
        results.push({
          memberCode: member.mbr_code,
          email: member.mbr_email,
          status: 'error',
          error: err.message,
        });
        errorCount++;
        console.error(`❌ Error processing ${member.mbr_code}:`, err.message);
      }
    }

    console.log('✅ Bulk account creation complete!');
    console.log(`📊 Summary: ${createdCount} created, ${skippedCount} skipped, ${errorCount} errors`);

    return c.json({ 
      success: true,
      total: members?.length || 0,
      successCount: createdCount,
      skippedCount,
      errorCount,
      passwordFormat: 'DPCG@MemberCode',
      results,
    });
  } catch (err: any) {
    console.error('Bulk create all accounts error:', err);
    return c.json({ error: err.message }, 500);
  }
});

// Admin: Diagnostic endpoint to check Firebase service account configuration
app.get("/make-server-34703121/admin/check-firebase-config", async (c) => {
  try {
    const raw = Deno.env.get('FIREBASE_SERVICE_ACCOUNT_KEY');
    if (!raw) {
      return c.json({ 
        status: 'missing',
        parseSuccess: false,
        message: 'FIREBASE_SERVICE_ACCOUNT_KEY environment variable is not set. Please add it in the Supabase dashboard under Project Settings → Edge Functions → Secrets.'
      });
    }

    const diagnostics: any = {
      rawLength: raw.length,
      firstChars: raw.substring(0, 80),
      lastChars: raw.substring(Math.max(0, raw.length - 80)),
      startsWithBrace: raw.trim().startsWith('{'),
      startsWithQuote: raw.trim().startsWith('"'),
      containsProjectId: raw.includes('project_id'),
      containsClientEmail: raw.includes('client_email'),
      containsPrivateKey: raw.includes('private_key'),
    };

    // Try to parse it
    try {
      const serviceAccount = parseServiceAccount();
      diagnostics.parseSuccess = true;
      diagnostics.projectId = serviceAccount.project_id;
      diagnostics.clientEmail = serviceAccount.client_email;
      diagnostics.hasPrivateKey = !!serviceAccount.private_key;
      diagnostics.privateKeyLength = serviceAccount.private_key?.length;
      diagnostics.privateKeyHasNewlines = serviceAccount.private_key?.includes('\n') ?? false;
      diagnostics.message = `✅ Service account parsed successfully for project: ${serviceAccount.project_id}`;
    } catch (parseErr: any) {
      diagnostics.parseSuccess = false;
      diagnostics.parseError = parseErr.message;
      diagnostics.message = `❌ Parse failed: ${parseErr.message}`;
    }

    return c.json(diagnostics);
  } catch (err: any) {
    return c.json({ error: err.message, parseSuccess: false }, 500);
  }
});

// Admin: Fix Firebase Auth accounts (lookup/create/reset via Admin SDK REST API)
// This endpoint uses the Firebase Identity Toolkit REST API with service account credentials
// to handle accounts that exist with unknown passwords or need to be created fresh.
app.post("/make-server-34703121/admin/fix-firebase-accounts", async (c) => {
  try {
    console.log('🔧 Starting Firebase account fix operation...');

    const body = await c.req.json();
    const { members } = body;

    if (!members || !Array.isArray(members) || members.length === 0) {
      return c.json({ error: 'No members provided. Send an array of {email, password, mbrCode, firestoreId}.' }, 400);
    }

    // Validate service account is configured
    try {
      parseServiceAccount();
    } catch (err: any) {
      console.error('Service account error:', err.message);
      return c.json({ 
        error: `Firebase service account not configured: ${err.message}. Please set the FIREBASE_SERVICE_ACCOUNT_KEY secret with your Firebase service account JSON.` 
      }, 500);
    }

    console.log(`📊 Processing ${members.length} members via Firebase Admin REST API...`);

    // Process in batches of 20 to avoid overwhelming the API
    const BATCH_SIZE = 20;
    const allResults: any[] = [];

    for (let i = 0; i < members.length; i += BATCH_SIZE) {
      const batch = members.slice(i, i + BATCH_SIZE);
      const batchResults = await fixFirebaseAccounts(batch);
      allResults.push(...batchResults);

      if (i + BATCH_SIZE < members.length) {
        console.log(`📈 Progress: ${Math.min(i + BATCH_SIZE, members.length)}/${members.length} processed`);
        // Small cooldown between batches
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }

    const fixedCount = allResults.filter(r => r.status === 'fixed').length;
    const createdCount = allResults.filter(r => r.status === 'created').length;
    const errorCount = allResults.filter(r => r.status === 'error').length;

    console.log(`✅ Firebase account fix complete: ${fixedCount} fixed, ${createdCount} created, ${errorCount} errors`);

    return c.json({
      success: true,
      total: allResults.length,
      fixedCount,
      createdCount,
      errorCount,
      results: allResults,
    });
  } catch (err: any) {
    console.error('Fix Firebase accounts error:', err);
    return c.json({ error: `Server error during Firebase account fix: ${err.message}` }, 500);
  }
});

// Admin: Single user lookup in Firebase Auth (diagnostic tool)
app.post("/make-server-34703121/admin/firebase-user-lookup", async (c) => {
  try {
    const body = await c.req.json();
    const { email } = body;

    if (!email) {
      return c.json({ error: 'Email is required' }, 400);
    }

    const serviceAccount = parseServiceAccount();
    const user = await getUserByEmail(serviceAccount, email);

    if (user) {
      return c.json({
        found: true,
        uid: user.localId,
        email: user.email,
        emailVerified: user.emailVerified,
        disabled: user.disabled || false,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
      });
    } else {
      return c.json({ found: false, email });
    }
  } catch (err: any) {
    console.error('Firebase user lookup error:', err);
    return c.json({ error: err.message }, 500);
  }
});

// Send complaint email
app.post("/make-server-34703121/send-complaint-email", async (c) => {
  try {
    const body = await c.req.json();
    const { memberEmail, memberName, subject, category, complaintId } = body;

    // Email sending would go here
    // For now, just log it
    console.log(`📧 Email would be sent to ${memberEmail}`);
    console.log(`Subject: Complaint #${complaintId} Received`);
    console.log(`Member: ${memberName}`);
    console.log(`Category: ${category}`);
    console.log(`Subject: ${subject}`);

    return c.json({ success: true });
  } catch (err: any) {
    console.error('Email error:', err);
    return c.json({ error: err.message }, 500);
  }
});

// Member: Change own password (requires current password verification)
app.post("/make-server-34703121/member/change-password", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized - No access token provided' }, 401);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    );

    // Verify user
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    if (authError || !user) {
      return c.json({ error: 'Unauthorized - Invalid token' }, 401);
    }

    const body = await c.req.json();
    const { currentPassword, newPassword } = body;

    if (!currentPassword || !newPassword) {
      return c.json({ error: 'Current password and new password are required' }, 400);
    }

    if (newPassword.length < 6) {
      return c.json({ error: 'New password must be at least 6 characters' }, 400);
    }

    // Verify current password by attempting to sign in
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email!,
      password: currentPassword,
    });

    if (signInError) {
      return c.json({ error: 'Current password is incorrect' }, 400);
    }

    // Use service role to update password
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
      user.id,
      { password: newPassword }
    );

    if (updateError) {
      console.error('Password update error:', updateError);
      return c.json({ error: 'Failed to update password' }, 500);
    }

    console.log(`✅ Password changed successfully for user: ${user.email}`);
    return c.json({ success: true, message: 'Password changed successfully' });
  } catch (err: any) {
    console.error('Change password error:', err);
    return c.json({ error: err.message }, 500);
  }
});

// Member: Request password reset (generates reset link)
app.post("/make-server-34703121/member/request-password-reset", async (c) => {
  try {
    const body = await c.req.json();
    const { email } = body;

    if (!email) {
      return c.json({ error: 'Email is required' }, 400);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    );

    // Use Supabase's built-in password reset
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${c.req.header('origin') || 'http://localhost:3000'}/reset-password`,
    });

    if (error) {
      console.error('Password reset request error:', error);
      // Don't reveal if email exists or not (security best practice)
      return c.json({ 
        success: true, 
        message: 'If an account exists with this email, a password reset link will be sent.' 
      });
    }

    console.log(`✅ Password reset email sent to: ${email}`);
    return c.json({ 
      success: true, 
      message: 'Password reset instructions have been sent to your email.' 
    });
  } catch (err: any) {
    console.error('Request password reset error:', err);
    return c.json({ error: err.message }, 500);
  }
});

// Admin: Reset member password (admin can reset any member's password)
app.post("/make-server-34703121/admin/reset-member-password", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized - No access token provided' }, 401);
    }

    const supabaseAuth = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    );

    // Verify admin user
    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser(accessToken);
    if (authError || !user) {
      return c.json({ error: 'Unauthorized - Invalid token' }, 401);
    }

    // Check if user is admin
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { data: member, error: memberError } = await supabase
      .from('members')
      .select('mbr_type')
      .eq('auth_user_id', user.id)
      .single();

    if (memberError || member?.mbr_type !== 'admin') {
      return c.json({ error: 'Forbidden - Admin access required' }, 403);
    }

    const body = await c.req.json();
    const { memberId, newPassword, resetToDefault } = body;

    if (!memberId) {
      return c.json({ error: 'Member ID is required' }, 400);
    }

    // Get member details
    const { data: targetMember, error: targetError } = await supabase
      .from('members')
      .select('mbr_code, auth_user_id, mbr_email, mbr_firstname, mbr_lastname')
      .eq('id', memberId)
      .single();

    if (targetError || !targetMember) {
      return c.json({ error: 'Member not found' }, 404);
    }

    if (!targetMember.auth_user_id) {
      return c.json({ error: 'Member does not have an auth account' }, 400);
    }

    // Generate password
    const password = resetToDefault 
      ? `DPCG@${targetMember.mbr_code}` 
      : newPassword;

    if (!password || password.length < 6) {
      return c.json({ error: 'Password must be at least 6 characters' }, 400);
    }

    // Update password using admin privileges
    const { error: updateError } = await supabase.auth.admin.updateUserById(
      targetMember.auth_user_id,
      { password }
    );

    if (updateError) {
      console.error('Admin password reset error:', updateError);
      return c.json({ error: 'Failed to reset password' }, 500);
    }

    console.log(`✅ Admin reset password for member: ${targetMember.mbr_code} (${targetMember.mbr_email})`);
    
    return c.json({ 
      success: true, 
      message: 'Password reset successfully',
      memberCode: targetMember.mbr_code,
      newPassword: password,
    });
  } catch (err: any) {
    console.error('Admin reset password error:', err);
    return c.json({ error: err.message }, 500);
  }
});

// Admin: Complete Member Onboarding — creates Firebase Auth accounts AND links them in Firestore
// This is the primary endpoint for the bulk member onboarding flow.
// It accepts members from the frontend (already imported into Firestore),
// creates their Firebase Auth accounts using synthetic emails, and writes
// the resulting UIDs back to the Firestore member documents.
app.post("/make-server-34703121/admin/onboard-create-accounts", async (c) => {
  try {
    console.log('🚀 Starting member account onboarding...');

    const body = await c.req.json();
    const { members } = body;

    // members: Array<{ mbrCode: string; firestoreDocId: string; displayName?: string }>
    if (!members || !Array.isArray(members) || members.length === 0) {
      return c.json({ error: 'No members provided. Send an array of {mbrCode, firestoreDocId, displayName}.' }, 400);
    }

    // Validate service account
    let serviceAccount: any;
    try {
      serviceAccount = parseServiceAccount();
    } catch (err: any) {
      console.error('Service account error:', err.message);
      return c.json({
        error: `Firebase service account not configured: ${err.message}. Please set the FIREBASE_SERVICE_ACCOUNT_KEY secret.`
      }, 500);
    }

    console.log(`📊 Processing ${members.length} members for onboarding...`);

    const results: any[] = [];
    const BATCH_SIZE = 20; // Process 20 at a time to avoid rate limiting

    for (let i = 0; i < members.length; i += BATCH_SIZE) {
      const batch = members.slice(i, i + BATCH_SIZE);

      for (const member of batch) {
        try {
          const mbrCode = (member.mbrCode || '').trim().toUpperCase();
          if (!mbrCode) {
            results.push({ mbrCode: 'UNKNOWN', status: 'error', message: 'Missing mbrCode' });
            continue;
          }

          const email = `${mbrCode.toLowerCase()}@members.dpcg.club`;
          const password = `DPCG@${mbrCode}`;
          const displayName = member.displayName || mbrCode;
          const firestoreDocId = member.firestoreDocId || mbrCode; // fallback to mbrCode as doc ID

          // ── Step 1: Check if Firebase Auth account already exists ──
          let uid: string | null = null;
          let action: 'created' | 'fixed' | 'error' | 'partial' = 'created';

          const existingUser = await getUserByEmail(serviceAccount, email);

          if (existingUser) {
            uid = existingUser.localId;
            // Reset password to the standard format
            const pwResult = await updateUserPassword(serviceAccount, uid, password);
            if (pwResult.success) {
              action = 'fixed';
              console.log(`🔄 Reset password for existing user ${mbrCode} (UID: ${uid.slice(0, 8)}...)`);
            } else {
              console.warn(`⚠️ Could not reset password for ${mbrCode}: ${pwResult.error}`);
              action = 'fixed'; // still usable
            }
          } else {
            // Create new Firebase Auth account
            const createResult = await createUser(serviceAccount, email, password, displayName);
            if ('uid' in createResult) {
              uid = createResult.uid;
              action = 'created';
              console.log(`✅ Created Firebase Auth account for ${mbrCode} (UID: ${uid.slice(0, 8)}...)`);
            } else {
              results.push({
                mbrCode,
                firestoreDocId,
                status: 'error',
                message: `Firebase Auth creation failed: ${createResult.error}`,
              });
              continue;
            }
          }

          // ── Step 2: Update Firestore document with the real UID ──
          if (uid) {
            const fsResult = await updateFirestoreDocument(
              serviceAccount,
              'members',
              firestoreDocId,
              {
                auth_user_id: uid,
                account_status: 'active',
                updated_at: new Date().toISOString(),
              }
            );

            if (fsResult.success) {
              results.push({
                mbrCode,
                firestoreDocId,
                uid,
                status: action,
                message: `Account ${action === 'created' ? 'created' : 'already existed (password reset)'}. Firestore updated with UID.`,
              });
            } else {
              // Auth account exists but Firestore update failed
              results.push({
                mbrCode,
                firestoreDocId,
                uid,
                status: 'partial',
                message: `Auth account ${action} but Firestore link failed: ${fsResult.error}`,
              });
            }
          }

          // Small delay between requests to avoid hitting rate limits
          await new Promise(resolve => setTimeout(resolve, 120));

        } catch (err: any) {
          results.push({
            mbrCode: member.mbrCode || 'UNKNOWN',
            status: 'error',
            message: `Unexpected error: ${err.message}`,
          });
          console.error(`❌ Error processing ${member.mbrCode}:`, err);
        }
      }

      // Cooldown between batches
      if (i + BATCH_SIZE < members.length) {
        const processed = Math.min(i + BATCH_SIZE, members.length);
        console.log(`📈 Onboarding progress: ${processed}/${members.length} processed`);
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }

    const createdCount = results.filter(r => r.status === 'created').length;
    const fixedCount   = results.filter(r => r.status === 'fixed').length;
    const partialCount = results.filter(r => r.status === 'partial').length;
    const errorCount   = results.filter(r => r.status === 'error').length;

    console.log(`✅ Onboarding complete: ${createdCount} created, ${fixedCount} fixed, ${partialCount} partial, ${errorCount} errors`);

    return c.json({
      success: true,
      total: results.length,
      createdCount,
      fixedCount,
      partialCount,
      errorCount,
      passwordFormat: 'DPCG@{MemberCode}',
      emailFormat: '{memberCode}@members.dpcg.club',
      results,
    });

  } catch (err: any) {
    console.error('Onboard create accounts error:', err);
    return c.json({ error: `Server error during onboarding: ${err.message}` }, 500);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// Admin: Purge orphan Firestore member documents
// Lists ALL documents in the "members" collection via service account REST API,
// compares them against the list of valid member codes sent from the frontend,
// and deletes any document whose ID is NOT in the valid set.
// This cleans up stale records from earlier imports that used auto-generated IDs.
// ─────────────────────────────────────────────────────────────────────────────
app.post("/make-server-34703121/admin/purge-orphan-members", async (c) => {
  try {
    console.log('🧹 Starting Firestore orphan member purge...');

    const body = await c.req.json();
    const { validCodes } = body;

    if (!validCodes || !Array.isArray(validCodes) || validCodes.length === 0) {
      return c.json({ error: 'validCodes array is required.' }, 400);
    }

    // Validate service account
    let serviceAccount: any;
    try {
      serviceAccount = parseServiceAccount();
    } catch (err: any) {
      return c.json({ error: `Firebase service account not configured: ${err.message}` }, 500);
    }

    // Build a normalised set of valid codes (uppercase)
    const validSet = new Set(validCodes.map((c: string) => c.trim().toUpperCase()));
    console.log(`📋 Valid member codes received: ${validSet.size}`);

    // List all document IDs currently in Firestore members collection
    const { ids: allIds, error: listErr } = await listFirestoreCollectionIds(serviceAccount, 'members');
    if (listErr) {
      console.error('Error listing members:', listErr);
      return c.json({ error: `Failed to list Firestore members: ${listErr}` }, 500);
    }
    console.log(`📊 Total Firestore member documents found: ${allIds.length}`);

    // Identify orphan IDs (not in the valid CSV set)
    const orphanIds = allIds.filter(id => !validSet.has(id.trim().toUpperCase()));
    console.log(`🗑️ Orphan documents to delete: ${orphanIds.length}`);

    if (orphanIds.length === 0) {
      return c.json({
        success: true,
        message: 'No orphan documents found — Firestore is already clean.',
        totalFound: allIds.length,
        validCount: allIds.length - orphanIds.length,
        deletedCount: 0,
        orphanIds: [],
      });
    }

    // Batch-delete orphan documents
    const { deleted, errors, errorMessages } = await batchDeleteFirestoreDocuments(
      serviceAccount,
      'members',
      orphanIds
    );

    console.log(`✅ Purge complete: ${deleted} deleted, ${errors} errors`);

    return c.json({
      success: true,
      message: `Purged ${deleted} orphan documents. ${errors > 0 ? `${errors} deletions failed.` : 'All cleaned up.'}`,
      totalFound: allIds.length,
      validCount: validSet.size,
      orphanCount: orphanIds.length,
      deletedCount: deleted,
      errorCount: errors,
      errorMessages,
      orphanIdsSample: orphanIds.slice(0, 20), // first 20 for debugging
    });

  } catch (err: any) {
    console.error('Purge orphan members error:', err);
    return c.json({ error: `Server error during purge: ${err.message}` }, 500);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// Admin: Get Firestore members count (via service account)
// Returns the real count of documents in the members collection.
// ─────────────────────────────────────────────────────────────────────────────
app.get("/make-server-34703121/admin/firestore-members-count", async (c) => {
  try {
    let serviceAccount: any;
    try {
      serviceAccount = parseServiceAccount();
    } catch (err: any) {
      return c.json({ error: `Service account not configured: ${err.message}`, count: null }, 500);
    }

    const { ids, error } = await listFirestoreCollectionIds(serviceAccount, 'members');
    if (error) {
      return c.json({ error, count: null }, 500);
    }

    return c.json({ success: true, count: ids.length });
  } catch (err: any) {
    return c.json({ error: err.message, count: null }, 500);
  }
});

Deno.serve(app.fetch);