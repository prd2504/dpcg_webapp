import React, { useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { CheckCircle, XCircle, Loader, User, Lock, Mail, Flame } from 'lucide-react';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../../utils/firebase/config';

export function FirebaseQuickSetup({ onNavigate }: { onNavigate: (page: string) => void }) {
  const [creating, setCreating] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const [email, setEmail] = useState('admin@dpcg.club');
  const [password, setPassword] = useState('admin@123');
  const [name, setName] = useState('Admin User');

  const createAdminAccount = async () => {
    setCreating(true);
    setResult(null);

    try {
      console.log('🔧 Creating Firebase admin account...');

      // Create the user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      console.log('✅ Firebase auth account created:', userCredential.user.uid);

      setResult({
        success: true,
        message: `✅ Admin account created successfully!\n\nEmail: ${email}\nPassword: ${password}\n\nYou can now log in!`,
      });

      setCreating(false);

      // Auto-redirect to login after 3 seconds
      setTimeout(() => {
        onNavigate('login');
      }, 3000);
    } catch (error: any) {
      console.error('❌ Exception:', error);
      
      // Check if user already exists
      if (error.code === 'auth/email-already-in-use') {
        setResult({
          success: true,
          message: '✅ Account already exists! You can now log in with these credentials.',
        });
        
        // Auto-redirect to login after 2 seconds
        setTimeout(() => {
          onNavigate('login');
        }, 2000);
      } else if (error.code === 'auth/configuration-not-found') {
        setResult({
          success: false,
          message: `❌ Firebase not configured!\n\nPlease set up Firebase first:\n1. Create a Firebase project\n2. Add your config to .env file\n3. Restart the dev server\n\nSee FIREBASE_SETUP_GUIDE.md for details.`,
        });
      } else if (error.code === 'auth/network-request-failed') {
        setResult({
          success: false,
          message: `❌ Network error!\n\nCheck your internet connection and try again.\n\nNote: Firebase works with Jio! (Unlike Supabase)`,
        });
      } else {
        setResult({
          success: false,
          message: `❌ Error: ${error.message}`,
        });
      }
      
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-900 via-orange-800 to-red-950 p-4 sm:p-8">
      <div className="max-w-4xl mx-auto">
        <Card className="bg-white/95 backdrop-blur-sm">
          <div className="p-6 sm:p-8">
            {/* Header Section */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-orange-500 to-red-600 rounded-full mb-4 shadow-lg">
                <Flame className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">
                Firebase Quick Setup
              </h1>
              <p className="text-base sm:text-lg text-gray-600 mb-4">
                Create the admin account for DPCG Management System
              </p>
              <div className="inline-block bg-green-100 border-2 border-green-400 rounded-lg px-6 py-3 shadow-md">
                <p className="text-sm sm:text-base font-bold text-green-800 flex items-center gap-2">
                  <span className="text-xl">✅</span>
                  <span>Works with Jio! (Supabase is blocked)</span>
                </p>
              </div>
            </div>

            {/* Instructions Box */}
            <div className="bg-orange-50 border-2 border-orange-300 rounded-xl p-5 mb-6 shadow-sm">
              <h3 className="font-bold text-orange-900 mb-3 text-lg flex items-center gap-2">
                <span className="text-xl">📋</span>
                What this does:
              </h3>
              <ul className="text-sm sm:text-base text-orange-800 space-y-2">
                <li className="flex items-start gap-3">
                  <span className="text-orange-600 font-bold mt-0.5">•</span>
                  <span>Creates an admin user in Firebase Authentication</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-orange-600 font-bold mt-0.5">•</span>
                  <span>Sets up login credentials for admin panel</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-orange-600 font-bold mt-0.5">•</span>
                  <span>No Jio blocking issues (Google Cloud infrastructure)</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-orange-600 font-bold mt-0.5">•</span>
                  <span>Takes about 5 seconds</span>
                </li>
              </ul>
            </div>

            {/* Form */}
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="Admin User"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="admin@dpcg.club"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="admin@123"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Default: admin@123 (you can change this)
                </p>
              </div>
            </div>

            {/* Result */}
            {result && (
              <div
                className={`p-4 rounded-lg mb-6 ${
                  result.success
                    ? 'bg-green-50 border border-green-200'
                    : 'bg-red-50 border border-red-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  {result.success ? (
                    <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                  )}
                  <div className="flex-1">
                    <p
                      className={`text-sm whitespace-pre-line ${
                        result.success ? 'text-green-800' : 'text-red-800'
                      }`}
                    >
                      {result.message}
                    </p>
                    {result.success && (
                      <p className="text-xs text-green-700 mt-2">
                        Redirecting to login in 3 seconds...
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="space-y-3">
              <Button
                onClick={createAdminAccount}
                disabled={creating}
                className="w-full bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700"
                size="lg"
              >
                {creating ? (
                  <>
                    <Loader className="w-5 h-5 mr-2 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  <>
                    <Flame className="w-5 h-5 mr-2" />
                    Create Admin Account
                  </>
                )}
              </Button>

              <div className="flex gap-3">
                <Button onClick={() => onNavigate('login')} variant="outline" className="flex-1">
                  Go to Login
                </Button>
                <Button onClick={() => onNavigate('home')} variant="outline" className="flex-1">
                  Back to Home
                </Button>
              </div>
            </div>

            {/* Firebase Info */}
            <div className="mt-6 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-xs text-blue-800">
                <strong>Why Firebase?</strong> Supabase is blocked by Jio networks in India. 
                Firebase (Google Cloud) works perfectly with all Indian ISPs including Jio, 
                Airtel, and Vi. Plus, it has a Mumbai data center for ultra-fast performance!
              </p>
            </div>
          </div>
        </Card>

        {/* Setup Guide Link */}
        <Card className="bg-white/95 backdrop-blur-sm mt-4">
          <div className="p-6">
            <h3 className="font-semibold text-gray-900 mb-3">Haven't Set Up Firebase Yet?</h3>
            <p className="text-sm text-gray-700 mb-4">
              If this is your first time, you need to create a Firebase project first.
              It takes about 15 minutes and is completely free!
            </p>
            <div className="space-y-2">
              <a
                href="https://console.firebase.google.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="block text-sm text-orange-600 hover:text-orange-700 font-medium hover:underline"
              >
                → Open Firebase Console
              </a>
              <p className="text-sm text-gray-600">
                Then check <code className="bg-gray-100 px-1 py-0.5 rounded text-xs">FIREBASE_SETUP_GUIDE.md</code> for step-by-step instructions
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}