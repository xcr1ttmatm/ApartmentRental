// src/Pages/TestAuth.jsx
import { useState } from 'react';
import { useAuth } from '../providers/AuthProvider';
import { generateAIResponse } from '../lib/ai';

function TestAuth() {
  const { user, profile, signUp, signIn, signOut, isAuthenticated, loading } = useAuth();
  const [mode, setMode] = useState('signin');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    full_name: '',
    phone: '',
    role: 'tenant'
  });
  const [message, setMessage] = useState('');
  const [aiMessage, setAiMessage] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('Processing...');

    if (mode === 'signup') {
      const result = await signUp(formData.email, formData.password, {
        role: formData.role,
        full_name: formData.full_name,
        phone: formData.phone
      });

      if (result.success) {
        setMessage('✅ Account created successfully!');
      } else {
        setMessage(`❌ Error: ${result.error}`);
      }
    } else {
      const result = await signIn(formData.email, formData.password);

      if (result.success) {
        setMessage('✅ Signed in successfully!');
      } else {
        setMessage(`❌ Error: ${result.error}`);
      }
    }
  };

  const handleSignOut = async () => {
    const result = await signOut();
    if (result.success) {
      setMessage('✅ Signed out successfully!');
      setFormData({ email: '', password: '', full_name: '', phone: '', role: 'tenant' });
      setAiResponse('');
    }
  };

  const testAI = async () => {
    if (!aiMessage.trim()) {
      setAiResponse('Please enter a message first!');
      return;
    }

    setAiLoading(true);
    setAiResponse('🤔 Thinking...');

    const result = await generateAIResponse({
      message: aiMessage,
      conversationId: user?.id || 'test-conversation',
      userRole: profile?.role || 'tenant',
      userData: {
        preferences: {
          budget: 1500,
          city: 'Manila'
        }
      }
    });

    if (result.success) {
      setAiResponse(result.response);
    } else {
      setAiResponse(`❌ Error: ${result.error}`);
    }

    setAiLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">🏠 Apartment Rental System</h1>
          <p className="text-gray-600">Testing Authentication & AI Integration</p>
        </div>

        {/* Status Card */}
        {isAuthenticated() ? (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-green-600">✅ Logged In</h2>
                <p className="text-gray-600 mt-1">Welcome back!</p>
              </div>
              <button
                onClick={handleSignOut}
                className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition"
              >
                Sign Out
              </button>
            </div>

            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Email</p>
                  <p className="font-semibold">{user?.email}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Role</p>
                  <p className="font-semibold capitalize">{profile?.role}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Full Name</p>
                  <p className="font-semibold">{profile?.full_name || 'Not set'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Phone</p>
                  <p className="font-semibold">{profile?.phone || 'Not set'}</p>
                </div>
              </div>
            </div>

            {/* AI Test Section */}
            <div className="mt-6 pt-6 border-t">
              <h3 className="text-lg font-bold mb-4">🤖 Test AI Chatbot (Gemini)</h3>
              <div className="space-y-3">
                <textarea
                  value={aiMessage}
                  onChange={(e) => setAiMessage(e.target.value)}
                  placeholder="Ask me anything about apartments... (e.g., 'I need a 2-bedroom apartment in Manila under $1500')"
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows="3"
                />
                <button
                  onClick={testAI}
                  disabled={aiLoading}
                  className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:bg-gray-400"
                >
                  {aiLoading ? 'Thinking...' : 'Send Message'}
                </button>

                {aiResponse && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm text-gray-500 mb-2">AI Response:</p>
                    <p className="text-gray-800 whitespace-pre-wrap">{aiResponse}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-lg p-6">
            {/* Mode Toggle */}
            <div className="flex gap-2 mb-6">
              <button
                onClick={() => setMode('signin')}
                className={`flex-1 py-2 rounded-lg font-semibold transition ${
                  mode === 'signin'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => setMode('signup')}
                className={`flex-1 py-2 rounded-lg font-semibold transition ${
                  mode === 'signup'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                Sign Up
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={formData.full_name}
                      onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="John Doe"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="+63 912 345 6789"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Role
                    </label>
                    <select
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="tenant">Tenant (Looking for apartments)</option>
                      <option value="landlord">Landlord (List properties)</option>
                      <option value="admin">Admin (System management)</option>
                    </select>
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="user@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="••••••••"
                />
              </div>

              <button
                type="submit"
                className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-semibold"
              >
                {mode === 'signup' ? 'Create Account' : 'Sign In'}
              </button>
            </form>

            {message && (
              <div className={`mt-4 p-3 rounded-lg ${
                message.includes('✅') ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
              }`}>
                {message}
              </div>
            )}
          </div>
        )}

        {/* Instructions */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-lg font-bold mb-3">📝 Testing Instructions</h3>
          <ol className="space-y-2 text-gray-700">
            <li><strong>1.</strong> Create an account with any test email (e.g., tenant@test.com)</li>
            <li><strong>2.</strong> Choose a role: Tenant, Landlord, or Admin</li>
            <li><strong>3.</strong> After logging in, check if your profile data appears correctly</li>
            <li><strong>4.</strong> Test the AI chatbot by asking apartment-related questions</li>
            <li><strong>5.</strong> Sign out and try signing in again</li>
          </ol>
        </div>

        {/* Environment Check */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <h4 className="font-semibold text-yellow-800 mb-2">⚙️ Environment Variables Status</h4>
          <div className="space-y-1 text-sm">
            <p className={import.meta.env.VITE_SUPABASE_URL ? '✅ text-green-700' : '❌ text-red-700'}>
              VITE_SUPABASE_URL: {import.meta.env.VITE_SUPABASE_URL ? 'Configured' : 'Missing'}
            </p>
            <p className={import.meta.env.VITE_SUPABASE_ANON_KEY ? '✅ text-green-700' : '❌ text-red-700'}>
              VITE_SUPABASE_ANON_KEY: {import.meta.env.VITE_SUPABASE_ANON_KEY ? 'Configured' : 'Missing'}
            </p>
            <p className={import.meta.env.VITE_GEMINI_API_KEY ? '✅ text-green-700' : '❌ text-red-700'}>
              VITE_GEMINI_API_KEY: {import.meta.env.VITE_GEMINI_API_KEY ? 'Configured' : 'Missing'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TestAuth;