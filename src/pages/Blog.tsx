import { useState, useEffect, useRef } from 'react';
import { BookOpen, Clock, ChevronRight, Bell, CheckCircle, X, Mail } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { blogPosts } from '../data/blogPosts';
import { BlogPost, BlogRead, BlogSubscriber } from '../types/blog';

export default function Blog() {
  const { user } = useAuth();
  const [selectedPostId, setSelectedPostId] = useState<string>(blogPosts[0].id);
  const articleRef = useRef<HTMLElement>(null);
  const isFirstRender = useRef(true);
  const [showSubscribeModal, setShowSubscribeModal] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [subscribeStatus, setSubscribeStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [inlineEmail, setInlineEmail] = useState('');
  const [inlineName, setInlineName] = useState('');
  const [inlineStatus, setInlineStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [inlineError, setInlineError] = useState('');

  const selectedPost = blogPosts.find(post => post.id === selectedPostId) || blogPosts[0];

  useEffect(() => {
    trackPostView(selectedPost);
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    articleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [selectedPostId]);

  const trackPostView = async (post: BlogPost) => {
    try {
      const readData: BlogRead = {
        user_id: user?.id || null,
        post_id: post.id,
        post_title: post.title,
      };
      await supabase.from('blog_reads').insert(readData);
    } catch (error) {
      console.error('Error tracking blog view:', error);
    }
  };

  const submitSubscribe = async (emailVal: string, nameVal: string) => {
    const subscriberData: BlogSubscriber = {
      email: emailVal.trim().toLowerCase(),
      name: nameVal.trim() || undefined,
    };
    const { error } = await supabase.from('blog_subscribers').insert(subscriberData);
    if (error) {
      if (error.code === '23505') {
        throw new Error('This email is already subscribed!');
      }
      throw error;
    }
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubscribeStatus('loading');
    setErrorMessage('');
    try {
      await submitSubscribe(email, name);
      setSubscribeStatus('success');
      setEmail('');
      setName('');
      setTimeout(() => {
        setShowSubscribeModal(false);
        setSubscribeStatus('idle');
      }, 2000);
    } catch (error: any) {
      setErrorMessage(error.message || 'Something went wrong. Please try again.');
      setSubscribeStatus('error');
    }
  };

  const handleInlineSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setInlineStatus('loading');
    setInlineError('');
    try {
      await submitSubscribe(inlineEmail, inlineName);
      setInlineStatus('success');
      setInlineEmail('');
      setInlineName('');
    } catch (error: any) {
      setInlineError(error.message || 'Something went wrong. Please try again.');
      setInlineStatus('error');
    }
  };

  const renderInlineMarkdown = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} className="font-semibold text-gray-900 dark:text-white">{part.slice(2, -2)}</strong>;
      }
      return <span key={i}>{part}</span>;
    });
  };

  const renderContent = (content: string) => {
    const lines = content.split('\n');
    const elements: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      if (line.startsWith('# ')) {
        elements.push(
          <h1 key={i} className="text-3xl font-bold text-gray-900 dark:text-white mt-8 mb-6">
            {line.substring(2)}
          </h1>
        );
      } else if (line.startsWith('## ')) {
        elements.push(
          <h2 key={i} className="text-2xl font-bold text-primary dark:text-accent mt-8 mb-4">
            {line.substring(3)}
          </h2>
        );
      } else if (line.startsWith('### ')) {
        elements.push(
          <h3 key={i} className="text-xl font-semibold text-gray-800 dark:text-gray-200 mt-6 mb-3">
            {line.substring(4)}
          </h3>
        );
      } else if (/^\d+\.\s/.test(line)) {
        const match = line.match(/^(\d+)\.\s(.*)$/);
        if (match) {
          const num = match[1];
          const text = match[2];
          elements.push(
            <div key={i} className="flex gap-4 my-5">
              <span className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-sm font-bold mt-0.5">
                {num}
              </span>
              <p className="text-gray-800 dark:text-gray-200 font-semibold leading-relaxed pt-1">
                {renderInlineMarkdown(text)}
              </p>
            </div>
          );
        }
      } else if (line.startsWith('**') && line.endsWith('**') && !line.slice(2, -2).includes('**')) {
        elements.push(
          <p key={i} className="font-bold text-gray-900 dark:text-white my-4">
            {line.substring(2, line.length - 2)}
          </p>
        );
      } else if (line.startsWith('- ❌')) {
        elements.push(
          <li key={i} className="ml-6 my-2 text-gray-700 dark:text-gray-300 list-none flex items-start gap-2">
            <span className="text-cta mt-0.5 flex-shrink-0">✗</span>
            <span>{renderInlineMarkdown(line.substring(4))}</span>
          </li>
        );
      } else if (line.startsWith('- ✅')) {
        elements.push(
          <li key={i} className="ml-6 my-2 text-gray-700 dark:text-gray-300 list-none flex items-start gap-2">
            <span className="text-green-600 mt-0.5 flex-shrink-0">✓</span>
            <span>{renderInlineMarkdown(line.substring(4))}</span>
          </li>
        );
      } else if (line.startsWith('- ')) {
        elements.push(
          <li key={i} className="ml-6 my-2 text-gray-700 dark:text-gray-300 flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-accent flex-shrink-0 mt-2.5"></span>
            <span>{renderInlineMarkdown(line.substring(2))}</span>
          </li>
        );
      } else if (line.startsWith('| ')) {
        // skip table rows
      } else if (line.trim() === '---') {
        elements.push(<hr key={i} className="my-8 border-t-2 border-gray-200 dark:border-gray-700" />);
      } else if (line.trim() === '') {
        elements.push(<div key={i} className="h-2" />);
      } else {
        elements.push(
          <p key={i} className="my-3 text-gray-700 dark:text-gray-300 leading-relaxed">
            {renderInlineMarkdown(line)}
          </p>
        );
      }

      i++;
    }

    return elements;
  };

  return (
    <div className="min-h-screen bg-base-light dark:bg-primary-dark">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="text-center mb-12 animate-fade-in">
          <h1 className="text-5xl font-bold text-primary dark:text-white mb-4">
            IELTS Success Blog
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
            Research-based strategies to avoid common mistakes and achieve Band 7+ in 2025
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <aside className="lg:col-span-1">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 sticky top-24">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center">
                <BookOpen className="w-5 h-5 mr-2 text-accent" />
                Recent Posts
              </h2>
              <nav className="space-y-3">
                {blogPosts.map((post) => (
                  <button
                    key={post.id}
                    onClick={() => setSelectedPostId(post.id)}
                    className={`w-full text-left p-4 rounded-xl transition-all hover-lift ${
                      selectedPostId === post.id
                        ? 'bg-accent text-white shadow-md'
                        : 'bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className={`font-semibold text-sm mb-2 line-clamp-3 ${
                          selectedPostId === post.id ? 'text-white' : 'text-gray-900 dark:text-white'
                        }`}>
                          {post.title}
                        </h3>
                        <div className="flex items-center space-x-2 text-xs">
                          <span className={`px-2 py-1 rounded-full ${
                            selectedPostId === post.id
                              ? 'bg-white bg-opacity-20'
                              : 'bg-accent bg-opacity-10 text-accent'
                          }`}>
                            {post.category}
                          </span>
                          <span className="opacity-75">{post.readTime}</span>
                        </div>
                      </div>
                      {selectedPostId === post.id && (
                        <ChevronRight className="w-5 h-5 flex-shrink-0 ml-2" />
                      )}
                    </div>
                  </button>
                ))}
              </nav>

              <button
                onClick={() => setShowSubscribeModal(true)}
                className="w-full mt-6 px-4 py-3 bg-cta text-white rounded-xl font-semibold hover:bg-cta-dark transition-all flex items-center justify-center space-x-2 hover-lift"
              >
                <Bell className="w-5 h-5" />
                <span>Subscribe for More</span>
              </button>
            </div>
          </aside>

          <main className="lg:col-span-3">
            <article ref={articleRef} className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden animate-fade-in">
              <div className="bg-gradient-to-r from-primary to-accent p-8 text-white">
                <div className="flex items-center space-x-3 mb-3">
                  <span className="px-3 py-1 bg-white bg-opacity-20 rounded-full text-sm font-medium">
                    {selectedPost.category}
                  </span>
                  <span className="flex items-center text-sm opacity-90">
                    <Clock className="w-4 h-4 mr-1" />
                    {selectedPost.readTime}
                  </span>
                </div>
                <h1 className="text-3xl lg:text-4xl font-bold mb-3">{selectedPost.title}</h1>
                <p className="text-blue-100 text-lg">{selectedPost.excerpt}</p>
                <p className="text-sm opacity-75 mt-4">Published: {selectedPost.publishedDate}</p>
              </div>

              <div className="p-8 lg:p-12 prose prose-lg max-w-none dark:prose-invert">
                {renderContent(selectedPost.content)}
              </div>

              <div className="px-8 lg:px-12 pb-12">
                <div className="border-2 border-gray-200 dark:border-gray-700 rounded-2xl p-8">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-cta rounded-xl flex items-center justify-center flex-shrink-0">
                      <Mail className="w-5 h-5 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                      Subscribe for More
                    </h3>
                  </div>
                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-6">
                    Get new IELTS tips delivered to your inbox. No spam, unsubscribe anytime.
                  </p>

                  {inlineStatus === 'success' ? (
                    <div className="flex items-center gap-3 py-4 animate-scale-in">
                      <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0" />
                      <p className="text-green-700 dark:text-green-400 font-medium">
                        You are subscribed. New posts will be sent to your inbox.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleInlineSubscribe} className="space-y-3">
                      <div className="flex flex-col sm:flex-row gap-3">
                        <input
                          type="text"
                          value={inlineName}
                          onChange={(e) => setInlineName(e.target.value)}
                          className="flex-1 px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent outline-none transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm placeholder-gray-400"
                          placeholder="Your name (optional)"
                        />
                        <input
                          type="email"
                          value={inlineEmail}
                          onChange={(e) => setInlineEmail(e.target.value)}
                          className="flex-1 px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent outline-none transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm placeholder-gray-400"
                          placeholder="your@email.com"
                          required
                        />
                        <button
                          type="submit"
                          disabled={inlineStatus === 'loading'}
                          className="px-6 py-3 bg-cta text-white rounded-xl font-semibold hover:bg-cta-dark transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap text-sm"
                        >
                          {inlineStatus === 'loading' ? 'Subscribing...' : 'Subscribe'}
                        </button>
                      </div>
                      {inlineError && (
                        <p className="text-sm text-cta dark:text-red-400">{inlineError}</p>
                      )}
                    </form>
                  )}
                </div>
              </div>
            </article>
          </main>
        </div>
      </div>

      {showSubscribeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-md w-full p-8 relative">
            <button
              onClick={() => {
                setShowSubscribeModal(false);
                setSubscribeStatus('idle');
                setErrorMessage('');
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            {subscribeStatus === 'success' ? (
              <div className="text-center py-8 animate-scale-in">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  Successfully Subscribed!
                </h3>
                <p className="text-gray-600 dark:text-gray-300">
                  You will receive updates on new posts and IELTS tips.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-12 h-12 bg-accent rounded-xl flex items-center justify-center">
                    <Bell className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                      Subscribe to Our Blog
                    </h2>
                    <p className="text-gray-600 dark:text-gray-300 text-sm">
                      Get the latest IELTS tips delivered to your inbox
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSubscribe} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent outline-none transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      placeholder="Your name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Email *
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent outline-none transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      placeholder="your@email.com"
                      required
                    />
                  </div>

                  {errorMessage && (
                    <div className="p-3 bg-red-50 dark:bg-red-900 dark:bg-opacity-20 border border-red-200 dark:border-red-800 rounded-xl">
                      <p className="text-sm text-red-700 dark:text-red-400">{errorMessage}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={subscribeStatus === 'loading'}
                    className="w-full py-3 bg-gradient-to-r from-accent to-accent-light text-white rounded-xl font-semibold hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {subscribeStatus === 'loading' ? 'Subscribing...' : 'Subscribe Now'}
                  </button>
                </form>

                <p className="text-xs text-gray-500 dark:text-gray-400 text-center mt-4">
                  We respect your privacy. Unsubscribe anytime.
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
