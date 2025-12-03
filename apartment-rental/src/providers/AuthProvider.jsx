// src/providers/AuthProvider.jsx
import { createContext, useContext, useEffect, useState } from 'react';
import { supabase, auth, profiles } from '../lib/supabase';

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load user session on mount
  useEffect(() => {
    loadUser();

    // Listen for auth changes
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          if (session?.user) {
            await loadUserProfile(session.user);
          }
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
          setProfile(null);
        }
      }
    );

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  // Load current user and profile
  const loadUser = async () => {
    try {
      setLoading(true);
      const { data: { session }, error: sessionError } = await auth.getSession();

      if (sessionError) throw sessionError;

      if (session?.user) {
        await loadUserProfile(session.user);
      }
    } catch (err) {
      console.error('Load user error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Load user profile from database
  const loadUserProfile = async (authUser) => {
    try {
      const { data: profileData, error: profileError } = await profiles.getProfile(authUser.id);

      if (profileError) throw profileError;

      setUser(authUser);
      setProfile(profileData);
    } catch (err) {
      console.error('Load profile error:', err);
      setError(err.message);
    }
  };

  // Sign up new user
  const signUp = async (email, password, userData = {}) => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: signUpError } = await auth.signUp(email, password, {
        role: userData.role || 'tenant',
        full_name: userData.full_name || '',
        phone: userData.phone || ''
      });

      if (signUpError) throw signUpError;

      // The profile will be created automatically by the database trigger
      // Wait a moment for the trigger to complete
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Load the profile
      if (data.user) {
        await loadUserProfile(data.user);
      }

      return { success: true, data };
    } catch (err) {
      console.error('Sign up error:', err);
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  // Sign in existing user
  const signIn = async (email, password) => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: signInError } = await auth.signIn(email, password);

      if (signInError) throw signInError;

      if (data.user) {
        await loadUserProfile(data.user);
      }

      return { success: true, data };
    } catch (err) {
      console.error('Sign in error:', err);
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  // Sign out user
  const signOut = async () => {
    try {
      setLoading(true);
      setError(null);

      const { error: signOutError } = await auth.signOut();

      if (signOutError) throw signOutError;

      setUser(null);
      setProfile(null);

      return { success: true };
    } catch (err) {
      console.error('Sign out error:', err);
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  // Update user profile
  const updateProfile = async (updates) => {
    try {
      setLoading(true);
      setError(null);

      if (!user) {
        throw new Error('No user logged in');
      }

      const { data, error: updateError } = await profiles.updateProfile(user.id, updates);

      if (updateError) throw updateError;

      setProfile(data);

      return { success: true, data };
    } catch (err) {
      console.error('Update profile error:', err);
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  // Check if user has specific role
  const hasRole = (role) => {
    return profile?.role === role;
  };

  // Check if user has any of the specified roles
  const hasAnyRole = (roles) => {
    return roles.includes(profile?.role);
  };

  // Check if user is admin
  const isAdmin = () => {
    return profile?.role === 'admin';
  };

  // Check if user is landlord
  const isLandlord = () => {
    return profile?.role === 'landlord';
  };

  // Check if user is tenant
  const isTenant = () => {
    return profile?.role === 'tenant';
  };

  // Check if user is authenticated
  const isAuthenticated = () => {
    return !!user && !!profile;
  };

  const value = {
    user,
    profile,
    loading,
    error,
    signUp,
    signIn,
    signOut,
    updateProfile,
    hasRole,
    hasAnyRole,
    isAdmin,
    isLandlord,
    isTenant,
    isAuthenticated,
    // Expose the role directly for convenience
    role: profile?.role
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Protected Route Component
export const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { loading, isAuthenticated, hasAnyRole } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated()) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h2>
          <p className="text-gray-600 mb-6">You need to be logged in to view this page.</p>
          <a href="/login" className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Go to Login
          </a>
        </div>
      </div>
    );
  }

  if (allowedRoles.length > 0 && !hasAnyRole(allowedRoles)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Unauthorized</h2>
          <p className="text-gray-600 mb-6">You don't have permission to access this page.</p>
          <a href="/" className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Go to Home
          </a>
        </div>
      </div>
    );
  }

  return children;
};