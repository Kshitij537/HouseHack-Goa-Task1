import type { IdentityInput } from '../types';

export type PostTemplate = 'official' | 'short' | 'flex';

export const POST_TEMPLATES: Array<{ id: PostTemplate; label: string; hint: string }> = [
  { id: 'official', label: 'Official', hint: 'Full credential announcement' },
  { id: 'short', label: 'Short', hint: 'One glance, one link' },
  { id: 'flex', label: 'Builder Flex', hint: 'For the group chat' },
];

export const POST_LIMIT = 280;

export interface PostContext {
  identity: IdentityInput;
  /** Public builder profile, once it exists. Omitted until the upload lands. */
  profileUrl?: string | null;
  /** Where someone reading the post goes to make their own. */
  appUrl: string;
}

const TAGS = {
  official: '#FrameInGoa #HHGoa2026 #HackerHouseGoa',
  short: '#FrameInGoa #HHGoa2026',
  flex: '#FrameInGoa #HHGoa2026',
} as const;

/**
 * The post is part of the product, not an afterthought — so the default is the
 * version we would want on the timeline, and the user edits from there.
 *
 * Every line is dropped when its field is empty: a post with a blank "💻" line
 * reads as broken software, and this text is the most public thing the app
 * produces.
 */
export function buildPost(template: PostTemplate, ctx: PostContext): string {
  const { identity, profileUrl, appUrl } = ctx;
  const name = identity.name.trim();
  const role = identity.role.trim();
  const title = identity.title.trim();

  const lines: string[] = [];

  if (template === 'official') {
    lines.push('🚀 I just generated my official Hacker House Goa 2026 Builder Passport!', '');
    if (name) lines.push(`👤 ${name}`);
    if (role) lines.push(`💻 ${role}`);
    if (title) lines.push(`🧠 ${title}`);
    lines.push(`🪪 ${identity.builderId}`, '');

    // One link, never two. X charges 23 characters per URL whatever its
    // length, and a second one pushed the default post past 280 — which is
    // how you end up with a share button that cannot be pressed. The profile
    // page already carries the "build your own" call to action, so when it
    // exists it is the only link the post needs.
    if (profileUrl) lines.push('📍 Verify my builder profile:', profileUrl, '');
    else lines.push('🛠️ Build your own card:', appUrl, '');

    lines.push(TAGS.official);
  } else if (template === 'short') {
    lines.push('Just got my HH Goa 2026 Builder Identity. 🌴⚡', '');
    if (title) lines.push(title, '');
    lines.push('Build yours:', profileUrl ?? appUrl, '', TAGS.short);
  } else {
    lines.push('HH Goa 2026 Builder Passport unlocked. 🔓🌴', '');
    if (name) lines.push(name);
    if (title) lines.push(title);
    lines.push('', 'See you in Goa.', '');
    lines.push(profileUrl ?? appUrl, '', TAGS.flex);
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * X counts every URL as 23 characters regardless of length, so a naive
 * `text.length` tells the user they are over the limit when they are not.
 */
export function postLength(text: string): number {
  const urls = text.match(/https?:\/\/\S+/g) ?? [];
  const withoutUrls = urls.reduce((acc, url) => acc.replace(url, ''), text);
  return withoutUrls.length + urls.length * 23;
}
