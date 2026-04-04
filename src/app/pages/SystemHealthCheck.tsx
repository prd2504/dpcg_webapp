import React, { useState, useEffect } from 'react';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { PerformanceDashboard } from '../components/PerformanceDashboard';
import { CheckCircle, XCircle, AlertCircle, Loader, RefreshCw } from 'lucide-react';
import { supabase } from '../../../utils/supabase/client';
import { projectId } from '../../../utils/firebase/config';

interface HealthCheck {
  name: string;
  status: 'success' | 'error' | 'warning' | 'loading';
  message: string;
  details?: string;
}

export function SystemHealthCheck({ onNavigate }: { onNavigate: (page: string) => void }) {
  const [checks, setChecks] = useState<HealthCheck[]>([]);
  const [running, setRunning] = useState(false);

  const runHealthChecks = async () => {
    setRunning(true);
    const results: HealthCheck[] = [];

    // 1. Check Supabase Connection
    results.push({ name: 'Firebase/Firestore Connection', status: 'loading', message: 'Checking...' });
    setChecks([...results]);

    try {
      const { data, error } = await Promise.race([
        supabase.from('members').select('count', { count: 'exact', head: true }),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), 5000)
        ),
      ]);

      if (error) {
        results[0] = {
          name: 'Firebase/Firestore Connection',
          status: 'error',
          message: 'Failed to connect',
          details: error.message,
        };
      } else {
        results[0] = {
          name: 'Firebase/Firestore Connection',
          status: 'success',
          message: 'Connected successfully',
          details: `${data || 0} members in database`,
        };
      }
    } catch (err: any) {
      results[0] = {
        name: 'Firebase/Firestore Connection',
        status: 'error',
        message: 'Connection timeout',
        details: err.message,
      };
    }
    setChecks([...results]);

    // 2. Check Authentication Service
    results.push({ name: 'Auth Service', status: 'loading', message: 'Checking...' });
    setChecks([...results]);

    try {
      const { data, error } = await Promise.race([
        supabase.auth.getSession(),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), 5000)
        ),
      ]);

      if (error) {
        results[1] = {
          name: 'Auth Service',
          status: 'error',
          message: 'Auth service error',
          details: error.message,
        };
      } else {
        results[1] = {
          name: 'Auth Service',
          status: 'success',
          message: 'Auth service operational',
          details: data.session ? 'User logged in' : 'No active session',
        };
      }
    } catch (err: any) {
      results[1] = {
        name: 'Auth Service',
        status: 'error',
        message: 'Auth service timeout',
        details: err.message,
      };
    }
    setChecks([...results]);

    // 3. Check Backend Server
    results.push({ name: 'Firebase Connectivity', status: 'loading', message: 'Checking...' });
    setChecks([...results]);

    try {
      const start = Date.now();
      const response = await Promise.race([
        fetch('https://firestore.googleapis.com/', { mode: 'no-cors' }),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), 5000)
        ),
      ]);

      const duration = Date.now() - start;
      if (duration < 2000) {
        results[2] = {
          name: 'Firebase Connectivity',
          status: 'success',
          message: 'Firebase services reachable',
          details: `Response time: ${duration}ms`,
        };
      } else {
        results[2] = {
          name: 'Firebase Connectivity',
          status: 'warning',
          message: 'Firebase services slow',
          details: `Response time: ${duration}ms`,
        };
      }
    } catch (err: any) {
      results[2] = {
        name: 'Firebase Connectivity',
        status: 'error',
        message: 'Cannot reach Firebase services',
        details: err.message,
      };
    }
    setChecks([...results]);

    // 4. Check Firestore Data Access
    results.push({ name: 'Firestore Data Access', status: 'loading', message: 'Checking...' });
    setChecks([...results]);

    try {
      // Test if we can query members table (RLS should allow this for authenticated users)
      const { error } = await supabase
        .from('members')
        .select('id')
        .limit(1);

      if (error) {
        results[3] = {
          name: 'Firestore Data Access',
          status: 'warning',
          message: 'Firestore security rules may be blocking queries',
          details: error.message,
        };
      } else {
        results[3] = {
          name: 'Firestore Data Access',
          status: 'success',
          message: 'Firestore security rules configured',
          details: 'Database access working correctly',
        };
      }
    } catch (err: any) {
      results[3] = {
        name: 'Firestore Data Access',
        status: 'error',
        message: 'Firestore data access check failed',
        details: err.message,
      };
    }
    setChecks([...results]);

    // 5. Check Admin Account
    results.push({ name: 'Admin Account', status: 'loading', message: 'Checking...' });
    setChecks([...results]);

    try {
      const { data: adminMember } = await supabase
        .from('members')
        .select('mbr_code, role, account_status')
        .eq('mbr_email', 'admin@dpcg.club')
        .single();

      if (adminMember) {
        if (adminMember.role === 'admin' && adminMember.account_status === 'active') {
          results[4] = {
            name: 'Admin Account',
            status: 'success',
            message: 'Admin account configured',
            details: `Member code: ${adminMember.mbr_code}`,
          };
        } else {
          results[4] = {
            name: 'Admin Account',
            status: 'warning',
            message: 'Admin account needs configuration',
            details: `Role: ${adminMember.role}, Status: ${adminMember.account_status}`,
          };
        }
      } else {
        results[4] = {
          name: 'Admin Account',
          status: 'warning',
          message: 'No admin member record',
          details: 'Admin auth user may exist without member record',
        };
      }
    } catch (err: any) {
      results[4] = {
        name: 'Admin Account',
        status: 'error',
        message: 'Admin check failed',
        details: err.message,
      };
    }
    setChecks([...results]);

    setRunning(false);
  };

  useEffect(() => {
    runHealthChecks();
  }, []);

  const getStatusIcon = (status: HealthCheck['status']) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-6 h-6 text-green-600" />;
      case 'error':
        return <XCircle className="w-6 h-6 text-red-600" />;
      case 'warning':
        return <AlertCircle className="w-6 h-6 text-yellow-600" />;
      case 'loading':
        return <Loader className="w-6 h-6 text-blue-600 animate-spin" />;
    }
  };

  const getStatusBadge = (status: HealthCheck['status']) => {
    switch (status) {
      case 'success':
        return 'bg-green-100 text-green-800';
      case 'error':
        return 'bg-red-100 text-red-800';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800';
      case 'loading':
        return 'bg-blue-100 text-blue-800';
    }
  };

  const allHealthy = checks.every(c => c.status === 'success');
  const hasErrors = checks.some(c => c.status === 'error');

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-950 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <button
            onClick={() => onNavigate('admin')}
            className="text-blue-200 hover:text-white mb-4 transition-colors"
          >
            ← Back to Admin
          </button>
          <h1 className="text-white mb-2">System Health Check</h1>
          <p className="text-blue-200">
            Comprehensive diagnostics for DPCG Sports Club Management System
          </p>
        </div>

        <Card className="bg-white/95 backdrop-blur-lg mb-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold">System Status</h2>
              <p className="text-gray-600 mt-1">
                {running ? 'Running checks...' : 'Last checked: ' + new Date().toLocaleString()}
              </p>
            </div>
            <Button
              onClick={runHealthChecks}
              disabled={running}
              className="flex items-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${running ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>

          {checks.length > 0 && (
            <div className="mb-6 p-4 rounded-lg bg-gray-50">
              <div className="flex items-center gap-3">
                {allHealthy ? (
                  <>
                    <CheckCircle className="w-8 h-8 text-green-600" />
                    <div>
                      <p className="font-semibold text-green-800">All Systems Operational</p>
                      <p className="text-sm text-green-600">Everything is working correctly</p>
                    </div>
                  </>
                ) : hasErrors ? (
                  <>
                    <XCircle className="w-8 h-8 text-red-600" />
                    <div>
                      <p className="font-semibold text-red-800">System Issues Detected</p>
                      <p className="text-sm text-red-600">Some components need attention</p>
                    </div>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-8 h-8 text-yellow-600" />
                    <div>
                      <p className="font-semibold text-yellow-800">Warnings Present</p>
                      <p className="text-sm text-yellow-600">System is functional with warnings</p>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          <div className="space-y-4">
            {checks.map((check, index) => (
              <div
                key={index}
                className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    {getStatusIcon(check.status)}
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold">{check.name}</h3>
                        <span
                          className={`text-xs px-2 py-1 rounded-full ${getStatusBadge(
                            check.status
                          )}`}
                        >
                          {check.status.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700">{check.message}</p>
                      {check.details && (
                        <p className="text-xs text-gray-500 mt-1">{check.details}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Performance Dashboard */}
        <div className="mb-6">
          <PerformanceDashboard />
        </div>

        <Card className="bg-blue-50/80 backdrop-blur-lg">
          <h3 className="font-semibold mb-3">Troubleshooting Tips</h3>
          <ul className="space-y-2 text-sm text-gray-700">
            <li>If connection checks fail, verify your internet connection</li>
            <li>If auth service fails, try clearing your browser cache and cookies</li>
            <li>If Firestore data access shows warnings, check Firestore security rules in Firebase Console</li>
            <li>If admin account shows warnings, create one via the Firebase Setup page</li>
            <li>For persistent issues, check the browser console for detailed error messages</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}