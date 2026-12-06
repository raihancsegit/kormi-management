'use client';

import React, { useState, useMemo } from 'react';
import { PaginationBar } from './PaginationBar';
import {
  MessageSquare,
  Flame,
  ThumbsUp,
  Share2,
  Image as ImageIcon,
  Send,
  MapPin,
  Clock,
  Sparkles,
  Award,
  Filter,
  CheckCircle2,
  ChevronDown,
  Layers
} from 'lucide-react';
import { SocialPost, CadreUser, FeedScope, ReactionType, PostComment } from '@kormi/shared-types';
import { api } from '@/lib/api';
import { supabaseInsertPost, supabaseReactPost } from '@/lib/supabase';

interface SocialFeedProps {
  currentUser: CadreUser;
  posts: SocialPost[];
  onRefreshPosts?: () => void;
}

export const SocialFeed: React.FC<SocialFeedProps> = ({
  currentUser,
  posts: initialPosts,
  onRefreshPosts
}) => {
  const [posts, setPosts] = useState<SocialPost[]>(initialPosts);
  const [selectedScope, setSelectedScope] = useState<string>('ALL');

  // New Post Composer State
  const [caption, setCaption] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [postScope, setPostScope] = useState<FeedScope>('UNION');
  const [locationName, setLocationName] = useState(
    currentUser.district_name_bn ? `${currentUser.district_name_bn}, বাংলাদেশ` : 'ঢাকা, বাংলাদেশ'
  );
  const [isPosting, setIsPosting] = useState(false);
  const [showImageInput, setShowImageInput] = useState(false);

  // Active expanded comments per post
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [commentsMap, setCommentsMap] = useState<Record<string, PostComment[]>>({
    'post-1': [
      {
        id: 'c-1',
        post_id: 'post-1',
        user_id: 'user-002',
        user_name: 'মো. আখতারুজ্জামান',
        user_role: 'বিভাগীয় সম্পাদক',
        comment: 'মাঠের শৃঙ্খলা বজায় রেখে প্রতিটি বুথ কমিটি চূড়ান্ত করুন। চট্টগ্রাম থেকে লাল সালাম!',
        created_at: '১০ মিনিট আগে'
      }
    ]
  });
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  // Reaction handling
  const handleReact = async (postId: string, reaction: ReactionType) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const isCurrent = p.user_reaction === reaction;
        const newReaction = isCurrent ? null : reaction;
        const inc = isCurrent ? -1 : 1;

        let likes = p.likes_count;
        let salutes = p.salutes_count;

        if (reaction === 'SALUTE' || reaction === 'FIRE') {
          salutes = Math.max(0, salutes + inc);
        } else {
          likes = Math.max(0, likes + inc);
        }

        return {
          ...p,
          user_reaction: newReaction,
          likes_count: likes,
          salutes_count: salutes
        };
      })
    );

    await api.reactToPost(postId, reaction);
    await supabaseReactPost(postId, reaction);
  };

  // Submit new post
  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caption.trim()) return;
    setIsPosting(true);

    const newPostData: SocialPost = {
      id: `post-${Date.now()}`,
      author_id: currentUser.id,
      author_name: currentUser.full_name,
      author_role: currentUser.designation_bn || 'মাঠ সংগঠক',
      author_avatar:
        currentUser.avatar_url ||
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      author_unit_bn: currentUser.unit_name_bn || 'কেন্দ্রীয় মনিটরিং সেল',
      caption: caption.trim(),
      media_urls: mediaUrl.trim() ? [mediaUrl.trim()] : [],
      scope: postScope,
      location_name: locationName.trim(),
      likes_count: 0,
      salutes_count: 1, // Author's initial salute
      comments_count: 0,
      shares_count: 0,
      user_reaction: 'SALUTE',
      is_approved: true,
      created_at: 'এইমাত্র'
    };

    setPosts([newPostData, ...posts]);
    setCaption('');
    setMediaUrl('');
    setShowImageInput(false);

    // Save to backend and Supabase
    try {
      await api.createPost(newPostData);
      await supabaseInsertPost(newPostData);
    } catch (e) {
      // offline handled
    }

    setIsPosting(false);
  };

  // Add Comment
  const handleAddComment = (postId: string) => {
    const text = (commentInputs[postId] || '').trim();
    if (!text) return;

    const newComment: PostComment = {
      id: `comm-${Date.now()}`,
      post_id: postId,
      user_id: currentUser.id,
      user_name: currentUser.full_name,
      user_role: currentUser.designation_bn || 'সংগঠক',
      user_avatar: currentUser.avatar_url,
      comment: text,
      created_at: 'এইমাত্র'
    };

    setCommentsMap((prev) => ({
      ...prev,
      [postId]: [...(prev[postId] || []), newComment]
    }));

    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, comments_count: p.comments_count + 1 } : p
      )
    );

    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
  };

  const [postPage, setPostPage] = useState(1);

  // Filter posts
  const filteredPosts = useMemo(
    () =>
      posts.filter((p) => {
        if (selectedScope === 'PHOTOS') return Boolean(p.media_urls && p.media_urls.length > 0);
        if (selectedScope === 'ALL') return true;
        return p.scope === selectedScope;
      }),
    [posts, selectedScope]
  );

  const pagedPosts = useMemo(
    () => filteredPosts.slice((postPage - 1) * 6, postPage * 6),
    [filteredPosts, postPage]
  );

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Top Banner */}
      <div className="glass-card p-5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-extrabold text-white">
              মাঠ সোশ্যাল বুলেটিন ও রিয়েল-টাইম অপারেশন ফিড
            </h2>
            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
              লাইভ ফিড v3.0
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            তৃণমূল কর্মী, বুথ এজেন্ট এবং বিভাগীয় নেতৃত্বের মাঠের কার্যক্রম, ছবি ও অপারেশনাল বার্তা
          </p>
        </div>

        {/* Scope Filter Tabs */}
        <div className="flex items-center gap-1.5 bg-obsidian-950 p-1 rounded-xl border border-slate-800 text-xs">
          {[
            { id: 'ALL', label: 'সকল ফিড' },
            { id: 'PHOTOS', label: `📸 ফটো গ্যালারি (${posts.filter((p) => Boolean(p.media_urls && p.media_urls.length > 0)).length})` },
            { id: 'NATIONAL_FEATURED', label: 'জাতীয়' },
            { id: 'DISTRICT', label: 'জেলা' },
            { id: 'UNION', label: 'তৃণমূল/বুথ' }
          ].map((scope) => (
            <button
              key={scope.id}
              onClick={() => setSelectedScope(scope.id)}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                selectedScope === scope.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {scope.label}
            </button>
          ))}
        </div>
      </div>

      {/* Post Composer Card */}
      <div className="glass-card p-5 rounded-2xl border border-slate-800/80 shadow-xl">
        <div className="flex items-start gap-3">
          <img
            src={
              currentUser.avatar_url ||
              'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'
            }
            alt={currentUser.full_name}
            className="w-10 h-10 rounded-xl object-cover border border-emerald-500/40 shrink-0"
          />
          <div className="flex-1 space-y-3">
            <form onSubmit={handleCreatePost}>
              <textarea
                rows={3}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder={`${currentUser.full_name}, মাঠের কার্যক্রম বা নির্দেশনামূলক বার্তা লিখুন...`}
                className="w-full bg-obsidian-950/80 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 resize-none leading-relaxed"
                required
              />

              {showImageInput && (
                <div className="mt-2 relative">
                  <ImageIcon className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="url"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="ছবির সরাসরি লিংক দিন (https://images.unsplash.com/...)"
                    className="w-full bg-obsidian-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80 mt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowImageInput(!showImageInput)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                      showImageInput
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>ছবি সংযুক্ত করুন</span>
                  </button>

                  <select
                    value={postScope}
                    onChange={(e) => setPostScope(e.target.value as FeedScope)}
                    className="bg-slate-900 border border-slate-800 text-slate-300 rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:border-emerald-500 font-medium"
                  >
                    <option value="UNION">ইউনিয়ন / তৃণমূল স্তর</option>
                    <option value="UPAZILA">উপজেলা স্তর</option>
                    <option value="DISTRICT">জেলা স্তর</option>
                    <option value="NATIONAL_FEATURED">জাতীয় হাই-কমান্ড স্তর</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isPosting || !caption.trim()}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-600/25 transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>পোস্ট প্রকাশ করুন</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Feed Cards Stream */}
      <div className="space-y-4">
        {filteredPosts.length === 0 ? (
          <div className="glass-card p-12 text-center text-slate-400 text-xs rounded-2xl">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 text-slate-600" />
            <p>এই স্তরে কোনো পোস্ট পাওয়া যায়নি। উপরে নতুন পোস্ট প্রকাশ করুন।</p>
          </div>
        ) : (
          pagedPosts.map((post) => {
            const hasComments = (commentsMap[post.id] || []).length > 0;
            const isCommentsOpen = Boolean(expandedComments[post.id]);
            const postComments = commentsMap[post.id] || [];

            return (
              <div
                key={post.id}
                className="glass-card p-5 rounded-2xl border border-slate-800/80 hover:border-slate-700/80 transition-all space-y-4"
              >
                {/* Author Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img
                      src={
                        post.author_avatar ||
                        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
                      }
                      alt={post.author_name}
                      className="w-10 h-10 rounded-xl object-cover border border-emerald-500/30 shrink-0"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-bold text-white hover:text-emerald-400 transition-colors">
                          {post.author_name}
                        </h4>
                        <span className="text-[10px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2 py-0.2 rounded-full font-bold">
                          {post.author_role}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                        <span className="text-slate-300 font-medium">{post.author_unit_bn}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3 text-slate-500" />
                          {post.created_at}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2.5 py-1 rounded-full font-bold">
                    {post.scope === 'NATIONAL_FEATURED'
                      ? 'কেন্দ্রীয়'
                      : post.scope === 'DISTRICT'
                      ? 'জেলা'
                      : 'মাঠ'}
                  </span>
                </div>

                {/* Caption Text */}
                <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                  {post.caption}
                </p>

                {/* Media Image Attachment */}
                {post.media_urls && post.media_urls.length > 0 && post.media_urls[0] && (
                  <div className="rounded-xl overflow-hidden border border-slate-800 max-h-96 bg-obsidian-950">
                    <img
                      src={post.media_urls[0]}
                      alt="পোস্টের ছবি"
                      className="w-full object-cover max-h-96 hover:scale-[1.01] transition-transform duration-300"
                    />
                  </div>
                )}

                {/* Location Footer */}
                {post.location_name && (
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span>{post.location_name}</span>
                  </div>
                )}

                {/* Interactive Action Bar */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-800/80 text-xs">
                  <div className="flex items-center gap-1 sm:gap-2">
                    {/* Salute Button */}
                    <button
                      onClick={() => handleReact(post.id, 'SALUTE')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-all ${
                        post.user_reaction === 'SALUTE'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-sm'
                          : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800'
                      }`}
                    >
                      <Award className="w-3.5 h-3.5 text-emerald-400" />
                      <span>সালাম</span>
                      <span className="font-mono ml-0.5 text-[11px]">{post.salutes_count}</span>
                    </button>

                    {/* Like Button */}
                    <button
                      onClick={() => handleReact(post.id, 'LIKE')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-all ${
                        post.user_reaction === 'LIKE'
                          ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 shadow-sm'
                          : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5 text-cyan-400" />
                      <span>সমর্থন</span>
                      <span className="font-mono ml-0.5 text-[11px]">{post.likes_count}</span>
                    </button>

                    {/* Fire Spirit Button */}
                    <button
                      onClick={() => handleReact(post.id, 'FIRE')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-all ${
                        post.user_reaction === 'FIRE'
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40 shadow-sm'
                          : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800'
                      }`}
                    >
                      <Flame className="w-3.5 h-3.5 text-amber-400" />
                      <span>স্পিরিট</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Comments Toggle */}
                    <button
                      onClick={() =>
                        setExpandedComments((prev) => ({
                          ...prev,
                          [post.id]: !prev[post.id]
                        }))
                      }
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold transition-all"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                      <span>মন্তব্য ({post.comments_count || postComments.length})</span>
                    </button>
                  </div>
                </div>

                {/* Expanded Comments Drawer */}
                {isCommentsOpen && (
                  <div className="pt-3 border-t border-slate-800/60 space-y-3 animate-fadeIn">
                    {/* Comments List */}
                    <div className="space-y-2">
                      {postComments.map((c) => (
                        <div
                          key={c.id}
                          className="p-3 bg-obsidian-950/90 rounded-xl border border-slate-800/80 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-white">{c.user_name}</span>
                              <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.2 rounded font-medium">
                                {c.user_role}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {c.created_at}
                            </span>
                          </div>
                          <p className="text-slate-300 text-[11px] leading-relaxed">{c.comment}</p>
                        </div>
                      ))}
                    </div>

                    {/* Add Comment Input */}
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={commentInputs[post.id] || ''}
                        onChange={(e) =>
                          setCommentInputs((prev) => ({
                            ...prev,
                            [post.id]: e.target.value
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleAddComment(post.id);
                        }}
                        placeholder="আপনার সাংগঠনিক মন্তব্য বা মতামত লিখুন..."
                        className="flex-1 bg-obsidian-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                      <button
                        onClick={() => handleAddComment(post.id)}
                        className="p-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-md transition-all"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
      <div className="rounded-2xl overflow-hidden border border-slate-800">
        <PaginationBar
          currentPage={postPage}
          totalItems={filteredPosts.length}
          pageSize={6}
          onPageChange={setPostPage}
          itemLabelBn="টি মাঠ পোস্ট"
        />
      </div>
    </div>
  );
};
