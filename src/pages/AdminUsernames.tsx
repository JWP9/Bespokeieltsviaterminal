import { useState, useEffect } from 'react';
import { Plus, Trash2, AlertCircle, CheckCircle, Lock } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface ReservedUsername {
  username: string;
  reserved_for: string;
  reason?: string;
  created_at: string;
}

export default function AdminUsernames() {
  const { isAdmin } = useAuth();
  const [reservedUsernames, setReservedUsernames] = useState<ReservedUsername[]>([]);
  const [loading, setLoading] = useState(true);
  const [newUsername, setNewUsername] = useState('');
  const [newReservedFor, setNewReservedFor] = useState('');
  const [newReason, setNewReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAdmin) return;
    loadReservedUsernames();
  }, [isAdmin]);

  const loadReservedUsernames = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('reserved_usernames')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReservedUsernames((data as ReservedUsername[]) || []);
    } catch (err) {
      console.error('Error loading reserved usernames:', err);
      setError('Failed to load reserved usernames');
    } finally {
      setLoading(false);
    }
  };

  const handleAddUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!newUsername.trim() || !newReservedFor.trim()) {
      setError('Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('reserved_usernames')
        .insert({
          username: newUsername.toLowerCase().trim(),
          reserved_for: newReservedFor,
          reason: newReason || null,
        });

      if (error) {
        if (error.code === '23505') {
          setError('This username is already reserved');
        } else {
          throw error;
        }
      } else {
        setMessage(`Username "${newUsername}" reserved successfully`);
        setNewUsername('');
        setNewReservedFor('');
        setNewReason('');
        await loadReservedUsernames();
      }
    } catch (err) {
      console.error('Error adding username:', err);
      setError('Failed to reserve username');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteUsername = async (username: string) => {
    if (!confirm(`Are you sure you want to unreserve "${username}"?`)) return;

    try {
      const { error } = await supabase
        .from('reserved_usernames')
        .delete()
        .eq('username', username);

      if (error) throw error;

      setMessage(`Username "${username}" unreserved successfully`);
      await loadReservedUsernames();
    } catch (err) {
      console.error('Error deleting username:', err);
      setError('Failed to unreserve username');
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 py-16 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <h2 className="text-lg font-semibold text-red-900 dark:text-red-200">Access Denied</h2>
                <p className="text-red-700 dark:text-red-300 mt-1">
                  Only administrators can access this page.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 py-16 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">Username Management</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Reserve usernames to prevent registration with protected handles
          </p>
        </div>

        {error && (
          <div className="mb-6 flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}

        {message && (
          <div className="mb-6 flex items-start gap-3 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <p className="text-green-700 dark:text-green-300">{message}</p>
          </div>
        )}

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
            <Plus className="w-6 h-6" />
            Reserve New Username
          </h2>

          <form onSubmit={handleAddUsername} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Username <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="e.g., bespoke-ielts"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Reserved For <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={newReservedFor}
                onChange={(e) => setNewReservedFor(e.target.value)}
                placeholder="e.g., Bespoke IELTS Admin"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Reason (Optional)
              </label>
              <textarea
                value={newReason}
                onChange={(e) => setNewReason(e.target.value)}
                placeholder="Why is this username reserved?"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white min-h-20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full px-6 py-3 bg-gradient-to-r from-teal-600 to-blue-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50"
            >
              {submitting ? 'Reserving...' : 'Reserve Username'}
            </button>
          </form>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
            <Lock className="w-6 h-6" />
            Reserved Usernames
          </h2>

          {loading ? (
            <div className="text-center py-8">
              <div className="inline-block w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-gray-600 dark:text-gray-400 mt-2">Loading...</p>
            </div>
          ) : reservedUsernames.length === 0 ? (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <p>No usernames reserved yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">Username</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">Reserved For</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">Reason</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">Date</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {reservedUsernames.map((item) => (
                    <tr
                      key={item.username}
                      className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                    >
                      <td className="py-3 px-4 font-mono text-teal-600 dark:text-teal-400">
                        @{item.username}
                      </td>
                      <td className="py-3 px-4 text-gray-900 dark:text-white">{item.reserved_for}</td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                        {item.reason || '-'}
                      </td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                        {new Date(item.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => handleDeleteUsername(item.username)}
                          className="flex items-center gap-1 px-3 py-1 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
