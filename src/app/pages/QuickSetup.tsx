import React, { useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { CheckCircle, XCircle, Loader, User, Lock, Mail } from 'lucide-react';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../../utils/firebase/config';

export function QuickSetup({ onNavigate }: { onNavigate: (page: string) => void }) {
  const [creating, setCreating] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const [email, setEmail] = useState('admin@dpcg.club');
  const [password, setPassword] = useState('admin@123');
  const [name, setName] = useState('Admin User');

  const createAdminAccount = async () => {
    setCreating(true);
    setResult(null);

    try {
      console.log('Creating admin account via Firebase...');

      // Create the user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      console.log('Firebase auth account created:', userCredential.user.uid);

      setResult({
        success: true,
        message: `Admin account created successfully!\n\nEmail: ${email}\nPassword: ${password}\n\nYou can now log in!`,
      });
    } catch (err: any) {
      console.error('Error creating admin:', err);
      let message = err.message || 'An error occurred';
      if (err.code === 'auth/email-already-in-use') {
        message = 'This email already has an account. You can log in directly!';
      }
      setResult({
        success: false,
        message,
      });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-950 p-8">
      <div className="max-w-2xl mx-auto">
        <Card className="bg-white/95 backdrop-blur-sm">
          <div className="p-8">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Quick Admin Setup</h1>
              <p className="text-gray-600">
                Create the admin account to access the DPCG management system
              </p>
            </div>

            {/* Instructions */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <h3 className="font-semibold text-blue-900 mb-2">What this does:</h3>
              <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
                <li>Creates an admin user in Firebase Auth</li>
                <li>Sets up login credentials</li>
                <li>Enables access to the Admin Panel</li>
                <li>Takes about 5 seconds</li>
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
                    className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                    className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                    className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                className="w-full"
                size="lg"
              >
                {creating ? (
                  <>
                    <Loader className="w-5 h-5 mr-2 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  <>
                    <User className="w-5 h-5 mr-2" />
                    Create Admin Account
                  </>
                )}
              </Button>

              <div className="flex gap-3">
                <Button onClick={() => onNavigate('login')} variant="outline" className="flex-1">
                  Go to Login
                </Button>
                <Button onClick={() => onNavigate('login-diagnostics')} variant="outline" className="flex-1">
                  Run Diagnostics
                </Button>
              </div>
            </div>

            {/* Warning */}
            <div className="mt-6 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-xs text-yellow-800">
                <strong>Note:</strong> This creates an account in Firebase Auth. You may need to
                confirm the email or disable email confirmation in Firebase settings.
              </p>
            </div>
          </div>
        </Card>

        {/* Alternative Method */}
        <Card className="bg-white/95 backdrop-blur-sm mt-4">
          <div className="p-6">
            <h3 className="font-semibold text-gray-900 mb-3">Alternative: Use Firebase Dashboard</h3>
            <ol className="text-sm text-gray-700 space-y-2 list-decimal list-inside">
              <li>Open your Firebase project dashboard</li>
              <li>Go to Authentication → Users</li>
              <li>Click "Add user" → "Create new user"</li>
              <li>Enter email: <code className="bg-gray-100 px-1 py-0.5 rounded">admin@dpcg.club</code></li>
              <li>Enter password: <code className="bg-gray-100 px-1 py-0.5 rounded">admin@123</code></li>
              <li>Disable "Auto Confirm User" if needed</li>
              <li>Click "Create user"</li>
            </ol>
          </div>
        </Card>
      </div>
    </div>
  );
}