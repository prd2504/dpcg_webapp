import React, { useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { CheckCircle, XCircle, Loader, AlertTriangle } from 'lucide-react';
import { supabase } from '../../../utils/supabase/client';
import { projectId } from '../../../utils/firebase/config';

export function LoginDiagnostics({ onNavigate }: { onNavigate: (page: string) => void }) {
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<any[]>([]);

  const runDiagnostics = async () => {
    setTesting(true);
    const diagnostics: any[] = [];

    // Test 1: Firebase/Firestore Connection
    diagnostics.push({ test: 'Firebase/Firestore Connection', status: 'testing', message: 'Testing...' });
    setResults([...diagnostics]);

    try {
      const { data, error } = await supabase.from('members').select('count', { count: 'exact', head: true });
      if (error) {
        diagnostics[0] = { test: 'Firebase/Firestore Connection', status: 'error', message: error.message };
      } else {
        diagnostics[0] = { test: 'Firebase/Firestore Connection', status: 'success', message: 'Connected successfully' };
      }
    } catch (err: any) {
      diagnostics[0] = { test: 'Firebase/Firestore Connection', status: 'error', message: err.message };
    }
    setResults([...diagnostics]);

    // Test 2: Check if admin user exists in Firestore
    diagnostics.push({ test: 'Admin User Check', status: 'testing', message: 'Checking...' });
    setResults([...diagnostics]);

    try {
      const { data: adminMember } = await supabase
        .from('members')
        .select('*')
        .eq('mbr_email', 'admin@dpcg.club')
        .single();
      
      if (adminMember) {
        diagnostics[1] = { test: 'Admin User Check', status: 'success', message: `Found admin member record: ${adminMember.mbr_code}` };
      } else {
        diagnostics[1] = { test: 'Admin User Check', status: 'warning', message: 'No admin member record found in Firestore. Admin login may still work via Firebase Auth.' };
      }
    } catch (err: any) {
      diagnostics[1] = { test: 'Admin User Check', status: 'warning', message: 'Could not check admin member record. This is OK if admin only exists in Firebase Auth.' };
    }
    setResults([...diagnostics]);

    // Test 3: Try to sign in with admin credentials
    diagnostics.push({ test: 'Admin Login Test', status: 'testing', message: 'Attempting login...' });
    setResults([...diagnostics]);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: 'admin@dpcg.club',
        password: 'admin@123',
      });

      if (error) {
        diagnostics[2] = { test: 'Admin Login Test', status: 'error', message: error.message };
      } else if (data.user) {
        diagnostics[2] = { test: 'Admin Login Test', status: 'success', message: `Login successful! User ID: ${data.user.id}` };
        
        // Sign out immediately
        await supabase.auth.signOut();
      }
    } catch (err: any) {
      diagnostics[2] = { test: 'Admin Login Test', status: 'error', message: err.message };
    }
    setResults([...diagnostics]);

    // Test 4: Check member record for admin
    diagnostics.push({ test: 'Admin Member Record', status: 'testing', message: 'Checking...' });
    setResults([...diagnostics]);

    try {
      const { data, error } = await supabase
        .from('members')
        .select('*')
        .eq('mbr_email', 'admin@dpcg.club')
        .maybeSingle();

      if (error) {
        diagnostics[3] = { test: 'Admin Member Record', status: 'error', message: error.message };
      } else if (data) {
        diagnostics[3] = { test: 'Admin Member Record', status: 'success', message: `Found member: ${data.mbr_code}` };
      } else {
        diagnostics[3] = { test: 'Admin Member Record', status: 'warning', message: 'No member record found' };
      }
    } catch (err: any) {
      diagnostics[3] = { test: 'Admin Member Record', status: 'error', message: err.message };
    }
    setResults([...diagnostics]);

    // Test 5: Network Speed
    diagnostics.push({ test: 'Network Speed', status: 'testing', message: 'Testing...' });
    setResults([...diagnostics]);

    try {
      const start = Date.now();
      await fetch('https://www.google.com/favicon.ico', { mode: 'no-cors' });
      const duration = Date.now() - start;
      
      if (duration < 1000) {
        diagnostics[4] = { test: 'Network Speed', status: 'success', message: `Fast (${duration}ms)` };
      } else if (duration < 3000) {
        diagnostics[4] = { test: 'Network Speed', status: 'warning', message: `Moderate (${duration}ms)` };
      } else {
        diagnostics[4] = { test: 'Network Speed', status: 'warning', message: `Slow (${duration}ms)` };
      }
    } catch (err: any) {
      diagnostics[4] = { test: 'Network Speed', status: 'error', message: 'Network unavailable' };
    }
    setResults([...diagnostics]);

    setTesting(false);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case 'testing':
        return <Loader className="w-5 h-5 text-blue-500 animate-spin" />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-950 p-8">
      <div className="max-w-4xl mx-auto">
        <Card className="bg-white/95 backdrop-blur-sm">
          <div className="p-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Login Diagnostics</h1>
            <p className="text-gray-600 mb-6">
              This page helps diagnose login issues by testing the Firebase connection, authentication, and Firestore database.
            </p>

            <Button
              onClick={runDiagnostics}
              disabled={testing}
              className="mb-6"
            >
              {testing ? (
                <>
                  <Loader className="w-4 h-4 mr-2 animate-spin" />
                  Running Tests...
                </>
              ) : (
                'Run Diagnostics'
              )}
            </Button>

            {results.length > 0 && (
              <div className="space-y-3">
                {results.map((result, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg"
                  >
                    {getStatusIcon(result.status)}
                    <div className="flex-1">
                      <div className="font-semibold text-gray-900">{result.test}</div>
                      <div className="text-sm text-gray-600">{result.message}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <h3 className="font-semibold text-blue-900 mb-2">Quick Fixes</h3>
              <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
                <li>If "Firebase/Firestore Connection" fails: Check your internet connection</li>
                <li>If "Admin User Check" fails: Create admin account via Firebase Setup page</li>
                <li>If "Admin Login Test" shows "Invalid credentials": Account needs to be created first</li>
                <li>If "Admin Member Record" is missing: Import member data into Firestore</li>
                <li>If "Network Speed" is slow: This may cause timeouts</li>
              </ul>
            </div>

            <div className="mt-6 flex gap-3">
              <Button onClick={() => onNavigate('home')} variant="outline">
                Back to Home
              </Button>
              <Button onClick={() => onNavigate('login')}>
                Go to Login
              </Button>
            </div>
          </div>
        </Card>

        {/* Environment Info */}
        <Card className="bg-white/95 backdrop-blur-sm mt-6">
          <div className="p-6">
            <h3 className="font-semibold text-gray-900 mb-3">Environment Info</h3>
            <div className="space-y-2 text-sm font-mono">
              <div className="grid grid-cols-2 gap-2">
                <span className="text-gray-600">Backend:</span>
                <span className="text-gray-900">Firebase / Firestore</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="text-gray-600">Project ID:</span>
                <span className="text-gray-900">{projectId}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="text-gray-600">Auth Domain:</span>
                <span className="text-gray-900">dpcg-club.firebaseapp.com</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="text-gray-600">Browser:</span>
                <span className="text-gray-900">{navigator.userAgent.split(' ').slice(-2).join(' ')}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="text-gray-600">Online:</span>
                <span className="text-gray-900">{navigator.onLine ? 'Yes' : 'No'}</span>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
