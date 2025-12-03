import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Helper functions for common operations
export const auth = {
  // Sign up with email and password
  signUp: async (email, password, userData = {}) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: userData // This will be available in raw_user_meta_data
      }
    });
    return { data, error };
  },

  // Sign in with email and password
  signIn: async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    return { data, error };
  },

  // Sign out
  signOut: async () => {
    const { error } = await supabase.auth.signOut();
    return { error };
  },

  // Get current session
  getSession: async () => {
    const { data, error } = await supabase.auth.getSession();
    return { data, error };
  },

  // Get current user
  getUser: async () => {
    const { data, error } = await supabase.auth.getUser();
    return { data, error };
  }
};

// Helper functions for profiles
export const profiles = {
  // Get profile by user ID
  getProfile: async (userId) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    return { data, error };
  },

  // Update profile
  updateProfile: async (userId, updates) => {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();
    return { data, error };
  },

  // Get all profiles (admin only)
  getAllProfiles: async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    return { data, error };
  }
};

// Helper functions for properties
export const properties = {
  // Get all available properties
  getAvailableProperties: async () => {
    const { data, error } = await supabase
      .from('properties')
      .select('*, profiles:landlord_id(full_name, email, phone)')
      .eq('status', 'available')
      .eq('is_verified', true)
      .order('created_at', { ascending: false });
    return { data, error };
  },

  // Get property by ID
  getProperty: async (propertyId) => {
    const { data, error } = await supabase
      .from('properties')
      .select('*, profiles:landlord_id(full_name, email, phone)')
      .eq('id', propertyId)
      .single();
    return { data, error };
  },

  // Get properties by landlord
  getLandlordProperties: async (landlordId) => {
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .eq('landlord_id', landlordId)
      .order('created_at', { ascending: false });
    return { data, error };
  },

  // Create property
  createProperty: async (propertyData) => {
    const { data, error } = await supabase
      .from('properties')
      .insert(propertyData)
      .select()
      .single();
    return { data, error };
  },

  // Update property
  updateProperty: async (propertyId, updates) => {
    const { data, error } = await supabase
      .from('properties')
      .update(updates)
      .eq('id', propertyId)
      .select()
      .single();
    return { data, error };
  },

  // Delete property
  deleteProperty: async (propertyId) => {
    const { error } = await supabase
      .from('properties')
      .delete()
      .eq('id', propertyId);
    return { error };
  },

  // Search properties with filters
  searchProperties: async (filters = {}) => {
    let query = supabase
      .from('properties')
      .select('*, profiles:landlord_id(full_name, email, phone)')
      .eq('status', 'available')
      .eq('is_verified', true);

    if (filters.city) {
      query = query.ilike('city', `%${filters.city}%`);
    }
    if (filters.minRent) {
      query = query.gte('monthly_rent', filters.minRent);
    }
    if (filters.maxRent) {
      query = query.lte('monthly_rent', filters.maxRent);
    }
    if (filters.bedrooms) {
      query = query.gte('bedrooms', filters.bedrooms);
    }
    if (filters.bathrooms) {
      query = query.gte('bathrooms', filters.bathrooms);
    }

    const { data, error } = await query.order('created_at', { ascending: false });
    return { data, error };
  }
};

// Helper functions for rental applications
export const applications = {
  // Get applications by tenant
  getTenantApplications: async (tenantId) => {
    const { data, error } = await supabase
      .from('rental_applications')
      .select('*, properties(*), profiles:landlord_id(full_name, email)')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false });
    return { data, error };
  },

  // Get applications by landlord
  getLandlordApplications: async (landlordId) => {
    const { data, error } = await supabase
      .from('rental_applications')
      .select('*, properties(*), profiles:tenant_id(full_name, email, phone)')
      .eq('landlord_id', landlordId)
      .order('created_at', { ascending: false });
    return { data, error };
  },

  // Create application
  createApplication: async (applicationData) => {
    const { data, error } = await supabase
      .from('rental_applications')
      .insert(applicationData)
      .select()
      .single();
    return { data, error };
  },

  // Update application status
  updateApplicationStatus: async (applicationId, status) => {
    const { data, error } = await supabase
      .from('rental_applications')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', applicationId)
      .select()
      .single();
    return { data, error };
  }
};

// Helper functions for messages
export const messages = {
  // Get messages by conversation
  getConversationMessages: async (conversationId) => {
    const { data, error } = await supabase
      .from('messages')
      .select('*, sender:sender_id(full_name, role), receiver:receiver_id(full_name, role)')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });
    return { data, error };
  },

  // Send message
  sendMessage: async (messageData) => {
    const { data, error } = await supabase
      .from('messages')
      .insert(messageData)
      .select()
      .single();
    return { data, error };
  },

  // Get user conversations
  getUserConversations: async (userId) => {
    const { data, error } = await supabase
      .from('messages')
      .select('conversation_id, property_id, created_at, sender:sender_id(full_name), receiver:receiver_id(full_name)')
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
      .order('created_at', { ascending: false });
    
    // Group by conversation_id to get unique conversations
    const uniqueConversations = data?.reduce((acc, msg) => {
      if (!acc.find(c => c.conversation_id === msg.conversation_id)) {
        acc.push(msg);
      }
      return acc;
    }, []);

    return { data: uniqueConversations, error };
  }
};

// Helper functions for notifications
export const notifications = {
  // Get user notifications
  getUserNotifications: async (userId) => {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    return { data, error };
  },

  // Create notification
  createNotification: async (notificationData) => {
    const { data, error } = await supabase
      .from('notifications')
      .insert(notificationData)
      .select()
      .single();
    return { data, error };
  },

  // Mark notification as read
  markAsRead: async (notificationId) => {
    const { data, error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
      .select()
      .single();
    return { data, error };
  },

  // Mark all notifications as read
  markAllAsRead: async (userId) => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);
    return { error };
  }
};

// Helper functions for user verification (Admin)
export const verification = {
  // Get all unverified users (admin only)
  getUnverifiedUsers: async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('is_verified', false)
      .order('created_at', { ascending: false });
    return { data, error };
  },

  // Verify user (admin only)
  verifyUser: async (userId, adminId, notes = '') => {
    const { data, error } = await supabase
      .from('profiles')
      .update({
        is_verified: true,
        verified_by: adminId,
        verified_at: new Date().toISOString(),
        verification_notes: notes
      })
      .eq('id', userId)
      .select()
      .single();
    return { data, error };
  },

  // Reject/Unverify user (admin only)
  unverifyUser: async (userId, notes = '') => {
    const { data, error } = await supabase
      .from('profiles')
      .update({
        is_verified: false,
        verification_notes: notes
      })
      .eq('id', userId)
      .select()
      .single();
    return { data, error };
  },

  // Create verification request
  createVerificationRequest: async (userId, message = '') => {
    const { data, error } = await supabase
      .from('verification_requests')
      .insert({
        user_id: userId,
        request_message: message
      })
      .select()
      .single();
    return { data, error };
  },

  // Get verification requests (admin only)
  getVerificationRequests: async (status = 'pending') => {
    let query = supabase
      .from('verification_requests')
      .select('*, profiles:user_id(*)');
    
    if (status) {
      query = query.eq('status', status);
    }
    
    const { data, error } = await query.order('created_at', { ascending: false });
    return { data, error };
  },

  // Approve verification request
  approveVerificationRequest: async (requestId, adminId, adminNotes = '') => {
    // First update the request
    const { data: request, error: requestError } = await supabase
      .from('verification_requests')
      .update({
        status: 'approved',
        reviewed_by: adminId,
        reviewed_at: new Date().toISOString(),
        admin_notes: adminNotes
      })
      .eq('id', requestId)
      .select('user_id')
      .single();

    if (requestError) return { data: null, error: requestError };

    // Then verify the user
    const { data, error } = await supabase
      .from('profiles')
      .update({
        is_verified: true,
        verified_by: adminId,
        verified_at: new Date().toISOString(),
        verification_notes: adminNotes
      })
      .eq('id', request.user_id)
      .select()
      .single();

    return { data, error };
  },

  // Reject verification request
  rejectVerificationRequest: async (requestId, adminId, adminNotes = '') => {
    const { data, error } = await supabase
      .from('verification_requests')
      .update({
        status: 'rejected',
        reviewed_by: adminId,
        reviewed_at: new Date().toISOString(),
        admin_notes: adminNotes
      })
      .eq('id', requestId)
      .select()
      .single();
    return { data, error };
  }
};