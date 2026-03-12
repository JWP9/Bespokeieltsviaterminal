import { useState, useEffect, useCallback } from 'react';
import { MessageCircle, ThumbsUp, ThumbsDown, Clock, Pin, Award, Filter, Plus, ArrowLeft, Send, Shield } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import UserBadge from '../components/UserBadge';

interface ForumPost {
  id: string;
  user_id: string;
  username: string;
  category: string;
  title: string;
  content: string;
  upvotes: number;
  is_pinned: boolean;
  teacher_reply: boolean;
  created_at: string;
  updated_at: string;
  reply_count: number;
  user_voted: number;
}

interface ForumReply {
  id: string;
  post_id: string;
  user_id: string;
  username: string;
  content: string;
  teacher_reply: boolean;
  created_at: string;
}

const CATEGORIES = [
  'All',
  'Speaking Part 2 & 3',
  'Writing Task 1',
  'Writing Task 2',
  'Listening & Reading',
  'Motivation & Study Plans',
  'Off-topic'
];

export default function Community() {
  const { user, isAdmin } = useAuth();
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showNewPost, setShowNewPost] = useState(false);
  const [selectedPost, setSelectedPost] = useState<ForumPost | null>(null);
  const [replies, setReplies] = useState<ForumReply[]>([]);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostCategory, setNewPostCategory] = useState(CATEGORIES[1]);
  const [replyContent, setReplyContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [voteLoading, setVoteLoading] = useState<string | null>(null);
  const [adminActionLoading, setAdminActionLoading] = useState<string | null>(null);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('get_forum_posts_with_stats', {
        p_category: selectedCategory === 'All' ? null : selectedCategory,
        p_user_id: user?.id ?? null
      });

      if (error) throw error;
      setPosts((data as ForumPost[]) || []);
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, user?.id]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const fetchReplies = async (postId: string) => {
    try {
      const { data, error } = await supabase.rpc('get_forum_replies_with_usernames', {
        p_post_id: postId
      });

      if (error) throw error;
      setReplies((data as ForumReply[]) || []);
    } catch (error) {
      console.error('Error fetching replies:', error);
    }
  };

  const handleCreatePost = async () => {
    if (!user || !newPostTitle.trim() || !newPostContent.trim()) return;

    try {
      const { error } = await supabase.from('forum_posts').insert({
        user_id: user.id,
        category: newPostCategory,
        title: newPostTitle,
        content: newPostContent
      });

      if (error) throw error;

      setNewPostTitle('');
      setNewPostContent('');
      setShowNewPost(false);
      fetchPosts();
    } catch (error) {
      console.error('Error creating post:', error);
    }
  };

  const handleCreateReply = async () => {
    if (!user || !selectedPost || !replyContent.trim()) return;

    try {
      const { error } = await supabase.from('forum_replies').insert({
        post_id: selectedPost.id,
        user_id: user.id,
        content: replyContent,
        teacher_reply: false
      });

      if (error) throw error;

      setReplyContent('');
      fetchReplies(selectedPost.id);
      fetchPosts();

      setSelectedPost(prev => prev ? { ...prev, reply_count: (prev.reply_count || 0) + 1 } : prev);
    } catch (error) {
      console.error('Error creating reply:', error);
    }
  };

  const handleVote = async (postId: string, voteType: number) => {
    if (!user) {
      alert('Please login to vote');
      return;
    }
    if (voteLoading) return;
    setVoteLoading(postId);

    try {
      const { data: existingVote } = await supabase
        .from('forum_votes')
        .select('*')
        .eq('post_id', postId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (existingVote) {
        if (existingVote.vote_type === voteType) {
          await supabase.from('forum_votes').delete().eq('id', existingVote.id);
          await supabase.rpc('update_post_votes', { post_id: postId, change: -voteType });
        } else {
          await supabase.from('forum_votes').update({ vote_type: voteType }).eq('id', existingVote.id);
          await supabase.rpc('update_post_votes', { post_id: postId, change: voteType * 2 });
        }
      } else {
        await supabase.from('forum_votes').insert({
          post_id: postId,
          user_id: user.id,
          vote_type: voteType
        });
        await supabase.rpc('update_post_votes', { post_id: postId, change: voteType });
      }

      fetchPosts();
      if (selectedPost?.id === postId) {
        const { data } = await supabase
          .from('forum_posts')
          .select('upvotes')
          .eq('id', postId)
          .maybeSingle();
        if (data) {
          setSelectedPost(prev => prev ? { ...prev, upvotes: data.upvotes } : prev);
        }
      }
    } catch (error) {
      console.error('Error voting:', error);
    } finally {
      setVoteLoading(null);
    }
  };

  const handlePinPost = async (postId: string, currentPinned: boolean) => {
    if (!isAdmin) return;
    setAdminActionLoading(postId);
    try {
      await supabase.rpc('pin_forum_post', { p_post_id: postId, p_pinned: !currentPinned });
      fetchPosts();
      if (selectedPost?.id === postId) {
        setSelectedPost(prev => prev ? { ...prev, is_pinned: !currentPinned } : prev);
      }
    } catch (error) {
      console.error('Error pinning post:', error);
    } finally {
      setAdminActionLoading(null);
    }
  };

  const handleMarkTeacherReply = async (replyId: string, currentValue: boolean) => {
    if (!isAdmin) return;
    setAdminActionLoading(replyId);
    try {
      await supabase.rpc('mark_teacher_reply', { p_reply_id: replyId, p_is_teacher: !currentValue });
      if (selectedPost) fetchReplies(selectedPost.id);
    } catch (error) {
      console.error('Error marking teacher reply:', error);
    } finally {
      setAdminActionLoading(null);
    }
  };

  const formatTimeAgo = (date: string) => {
    const now = new Date();
    const then = new Date(date);
    const seconds = Math.floor((now.getTime() - then.getTime()) / 1000);

    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
    return then.toLocaleDateString();
  };

  if (selectedPost) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => {
              setSelectedPost(null);
              setReplies([]);
            }}
            className="flex items-center text-teal-600 hover:text-teal-700 mb-6 font-semibold"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Forum
          </button>

          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8 mb-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-4 py-1.5 bg-teal-100 text-teal-700 rounded-full text-sm font-semibold">
                  {selectedPost.category}
                </span>
                {selectedPost.is_pinned && (
                  <span className="flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-semibold">
                    <Pin className="w-3 h-3" />
                    Pinned
                  </span>
                )}
              </div>
              {isAdmin && (
                <button
                  onClick={() => handlePinPost(selectedPost.id, selectedPost.is_pinned)}
                  disabled={adminActionLoading === selectedPost.id}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    selectedPost.is_pinned
                      ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                      : 'bg-gray-100 text-gray-600 hover:bg-amber-100 hover:text-amber-700'
                  }`}
                >
                  <Pin className="w-3.5 h-3.5" />
                  {selectedPost.is_pinned ? 'Unpin' : 'Pin Post'}
                </button>
              )}
            </div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">{selectedPost.title}</h1>
            <div className="mb-4">
              <UserBadge username={selectedPost.username} link={false} />
            </div>
            <div className="prose max-w-none text-gray-700 dark:text-gray-300 mb-6 whitespace-pre-wrap">
              {selectedPost.content}
            </div>
            <div className="flex items-center gap-6 text-sm text-gray-500 border-t dark:border-gray-700 pt-4">
              <span className="flex items-center">
                <Clock className="w-4 h-4 mr-1" />
                {formatTimeAgo(selectedPost.created_at)}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleVote(selectedPost.id, 1)}
                  disabled={!!voteLoading}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-teal-50 transition-colors ${
                    selectedPost.user_voted === 1 ? 'text-teal-600 font-semibold bg-teal-50' : 'text-gray-500'
                  }`}
                >
                  <ThumbsUp className="w-4 h-4" />
                  {selectedPost.upvotes}
                </button>
                <button
                  onClick={() => handleVote(selectedPost.id, -1)}
                  disabled={!!voteLoading}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-red-50 transition-colors ${
                    selectedPost.user_voted === -1 ? 'text-red-500 font-semibold bg-red-50' : 'text-gray-500'
                  }`}
                >
                  <ThumbsDown className="w-4 h-4" />
                </button>
              </div>
              <span className="flex items-center">
                <MessageCircle className="w-4 h-4 mr-1" />
                {replies.length} replies
              </span>
            </div>
          </div>

          <div className="bg-teal-50 dark:bg-teal-900/20 border-l-4 border-teal-600 p-6 rounded-lg mb-8">
            <p className="font-semibold text-teal-900 dark:text-teal-100 flex items-center">
              <Award className="w-5 h-5 mr-2" />
              Teacher replies appear with a teal badge
            </p>
          </div>

          <div className="space-y-4 mb-8">
            {replies.map((reply) => (
              <div
                key={reply.id}
                className={`bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 ${
                  reply.teacher_reply ? 'border-2 border-teal-500' : ''
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    {reply.teacher_reply && (
                      <span className="inline-flex items-center px-3 py-1 bg-teal-600 text-white rounded-full text-xs font-semibold mb-3">
                        <Award className="w-3 h-3 mr-1" />
                        Teacher
                      </span>
                    )}
                  </div>
                  {isAdmin && (
                    <button
                      onClick={() => handleMarkTeacherReply(reply.id, reply.teacher_reply)}
                      disabled={adminActionLoading === reply.id}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                        reply.teacher_reply
                          ? 'bg-teal-100 text-teal-700 hover:bg-teal-200'
                          : 'bg-gray-100 text-gray-500 hover:bg-teal-100 hover:text-teal-700'
                      }`}
                    >
                      <Shield className="w-3 h-3" />
                      {reply.teacher_reply ? 'Remove Teacher' : 'Mark Teacher'}
                    </button>
                  )}
                </div>
                <div className="prose max-w-none text-gray-700 dark:text-gray-300 mb-3 whitespace-pre-wrap">
                  {reply.content}
                </div>
                <div className="flex items-center justify-between text-sm text-gray-500">
                  <UserBadge username={reply.username} isTeacher={reply.teacher_reply} link={false} />
                  <span>{formatTimeAgo(reply.created_at)}</span>
                </div>
              </div>
            ))}
          </div>

          {user ? (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Add Reply</h3>
              <textarea
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                placeholder="Share your thoughts or advice..."
                className="w-full p-4 border-2 border-gray-200 dark:border-gray-600 rounded-lg focus:border-teal-500 focus:outline-none min-h-32 mb-4 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
              <button
                onClick={handleCreateReply}
                disabled={!replyContent.trim()}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-teal-600 to-blue-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50"
              >
                <Send className="w-5 h-5" />
                Post Reply
              </button>
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 text-center">
              <p className="text-gray-600 dark:text-gray-400 mb-4">Please login to reply to this post</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 py-16 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">Student Community</h1>
          <p className="text-lg text-gray-700 dark:text-gray-300 max-w-2xl mx-auto">
            Real students helping each other reach Band 7+. Ask questions, share ideas, and get tips from others on the same journey.
          </p>
        </div>

        <div className="bg-teal-50 dark:bg-teal-900/20 border-l-4 border-teal-600 p-6 rounded-lg mb-10">
          <p className="font-semibold text-teal-900 dark:text-teal-100 flex items-center">
            <Award className="w-5 h-5 mr-2" />
            Teacher replies in teal – look for the badge
          </p>
        </div>

        <div className="flex items-center justify-between mb-8 gap-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-2 flex-1">
            <Filter className="w-5 h-5 text-gray-600 dark:text-gray-400 flex-shrink-0" />
            {CATEGORIES.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 rounded-lg font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === category
                    ? 'bg-gradient-to-r from-teal-600 to-blue-600 text-white'
                    : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
          {user && (
            <button
              onClick={() => setShowNewPost(true)}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-teal-600 to-blue-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all flex-shrink-0"
            >
              <Plus className="w-5 h-5" />
              New Post
            </button>
          )}
        </div>

        {showNewPost && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Create New Post</h2>

              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Category</label>
                <select
                  value={newPostCategory}
                  onChange={(e) => setNewPostCategory(e.target.value)}
                  className="w-full p-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg focus:border-teal-500 focus:outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  {CATEGORIES.filter(c => c !== 'All').map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Title</label>
                <input
                  type="text"
                  value={newPostTitle}
                  onChange={(e) => setNewPostTitle(e.target.value)}
                  placeholder="What's your question or topic?"
                  className="w-full p-3 border-2 border-gray-200 dark:border-gray-600 rounded-lg focus:border-teal-500 focus:outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Content</label>
                <textarea
                  value={newPostContent}
                  onChange={(e) => setNewPostContent(e.target.value)}
                  placeholder="Share your question or thoughts in detail..."
                  className="w-full p-4 border-2 border-gray-200 dark:border-gray-600 rounded-lg focus:border-teal-500 focus:outline-none min-h-48 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleCreatePost}
                  disabled={!newPostTitle.trim() || !newPostContent.trim()}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-teal-600 to-blue-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50"
                >
                  Create Post
                </button>
                <button
                  onClick={() => {
                    setShowNewPost(false);
                    setNewPostTitle('');
                    setNewPostContent('');
                  }}
                  className="px-6 py-3 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg font-semibold hover:bg-gray-300 dark:hover:bg-gray-500 transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-12 h-12 border-4 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-gray-600 dark:text-gray-400 mt-4">Loading posts...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-12 text-center">
            <MessageCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">No posts yet</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">Be the first to start a discussion in this category!</p>
            {user && (
              <button
                onClick={() => setShowNewPost(true)}
                className="px-6 py-3 bg-gradient-to-r from-teal-600 to-blue-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all"
              >
                Create First Post
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <div
                key={post.id}
                onClick={() => {
                  setSelectedPost(post);
                  fetchReplies(post.id);
                }}
                className="bg-white dark:bg-gray-800 rounded-xl shadow-md hover:shadow-xl transition-all p-6 cursor-pointer group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    {post.is_pinned && (
                      <span className="flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-xs font-semibold">
                        <Pin className="w-3 h-3" />
                        Pinned
                      </span>
                    )}
                    <span className="px-3 py-1 bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 rounded-full text-xs font-semibold">
                      {post.category}
                    </span>
                    {post.teacher_reply && (
                      <span className="px-3 py-1 bg-teal-600 text-white rounded-full text-xs font-semibold flex items-center">
                        <Award className="w-3 h-3 mr-1" />
                        Teacher Replied
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {isAdmin && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePinPost(post.id, post.is_pinned);
                        }}
                        disabled={adminActionLoading === post.id}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                          post.is_pinned
                            ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                            : 'bg-gray-100 text-gray-500 hover:bg-amber-100 hover:text-amber-700'
                        }`}
                      >
                        <Pin className="w-3 h-3" />
                        {post.is_pinned ? 'Unpin' : 'Pin'}
                      </button>
                    )}
                    <span className="text-xs text-gray-500 flex items-center whitespace-nowrap">
                      <Clock className="w-3 h-3 mr-1" />
                      {formatTimeAgo(post.created_at)}
                    </span>
                  </div>
                </div>
                <div className="mb-2">
                  <UserBadge username={post.username} link={false} />
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white group-hover:text-teal-600 transition-colors mb-2">
                  {post.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-2">{post.content}</p>
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleVote(post.id, 1);
                      }}
                      disabled={!!voteLoading}
                      className={`flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-teal-50 transition-colors ${
                        post.user_voted === 1 ? 'text-teal-600 font-semibold' : ''
                      }`}
                    >
                      <ThumbsUp className="w-4 h-4" />
                      {post.upvotes}
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleVote(post.id, -1);
                      }}
                      disabled={!!voteLoading}
                      className={`flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-red-50 transition-colors ${
                        post.user_voted === -1 ? 'text-red-500 font-semibold' : ''
                      }`}
                    >
                      <ThumbsDown className="w-4 h-4" />
                    </button>
                  </div>
                  <span className="flex items-center">
                    <MessageCircle className="w-4 h-4 mr-1" />
                    {post.reply_count} replies
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {!user && !showNewPost && (
          <div className="mt-8 bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 text-center">
            <p className="text-gray-600 dark:text-gray-400 text-lg">
              Please login to create posts and reply to discussions
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
