import type SvgIcon from '@mui/material/SvgIcon';
import AltRoute from '@mui/icons-material/AltRoute';
import Article from '@mui/icons-material/Article';
import Cable from '@mui/icons-material/Cable';
import Campaign from '@mui/icons-material/Campaign';
import Category from '@mui/icons-material/Category';
import Dashboard from '@mui/icons-material/Dashboard';
import Drafts from '@mui/icons-material/Drafts';
import Extension from '@mui/icons-material/Extension';
import Flag from '@mui/icons-material/Flag';
import Forum from '@mui/icons-material/Forum';
import Gavel from '@mui/icons-material/Gavel';
import Group from '@mui/icons-material/Group';
import History from '@mui/icons-material/History';
import Hub from '@mui/icons-material/Hub';
import Link from '@mui/icons-material/Link';
import LocalOffer from '@mui/icons-material/LocalOffer';
import Mail from '@mui/icons-material/Mail';
import MenuBook from '@mui/icons-material/MenuBook';
import Movie from '@mui/icons-material/Movie';
import PermMedia from '@mui/icons-material/PermMedia';
import Person from '@mui/icons-material/Person';
import Settings from '@mui/icons-material/Settings';
import Share from '@mui/icons-material/Share';
import TravelExplore from '@mui/icons-material/TravelExplore';
import Tune from '@mui/icons-material/Tune';

type Icon = typeof SvgIcon;
export interface Item { to: string; name: string; icon: Icon; badge?: 'commentsWaiting' | 'reportsOpen'; /** Other words people search for. */ also: string }
export interface Group { name: string; id: string; icon: Icon; items: Item[] }
export const NAV: (Item | Group)[] = [
  { to: '/', name: 'Dashboard', icon: Dashboard, also: 'overview counts home' },
  { name: 'Blog', id: 'blog', icon: MenuBook, items: [
    { to: '/posts', name: 'Posts', icon: Article, also: 'articles drafts scheduled trash' }, { to: '/categories', name: 'Categories', icon: Category, also: 'topics colour' }, { to: '/tags', name: 'Tags', icon: LocalOffer, also: 'topics merge rename' }, { to: '/authors', name: 'Authors', icon: Group, also: 'bio photo writer' },
    { to: '/comments', name: 'Comments and likes', icon: Forum, badge: 'commentsWaiting', also: 'approve reject reply shares engagement' }, { to: '/newsletter', name: 'Newsletter', icon: Mail, also: 'subscribers email people sent mails log failed weekly test' },
  ] },
  { to: '/videos', name: 'Videos', icon: Movie, also: 'reels upload hindi english chapters' },
  { to: '/links', name: 'Short links', icon: Link, also: 'url shortener bitly clicks tracking location analytics share' },
  { to: '/files', name: 'Media and space', icon: PermMedia, also: 'images files alt text uploads storage disk size vps' },
  { to: '/reports', name: 'Reports', icon: Flag, badge: 'reportsOpen', also: 'take down content copyright complaint' },
  { name: 'Connections', id: 'connections', icon: Hub, items: [
    { to: '/integrations', name: 'Integrations', icon: Extension, also: 'keys api connect' }, { to: '/slack', name: 'Slack alerts', icon: Campaign, also: 'channel notification messages' }, { to: '/mcp-connection', name: 'MCP connection', icon: Cable, also: 'claude token apps' },
  ] },
  { name: 'Settings', id: 'settings', icon: Settings, items: [
    { to: '/settings/site', name: 'Site', icon: Tune, also: 'name headline about tagline description' }, { to: '/settings/comments', name: 'Comment rules', icon: Gavel, also: 'blocked words ai model' }, { to: '/settings/emails', name: 'Email templates', icon: Drafts, also: 'mail words subject weekly welcome confirm preview' }, { to: '/settings/profiles', name: 'Social profiles', icon: Share, also: 'instagram youtube linkedin facebook footer icons' },
    { to: '/settings/search', name: 'Search engines', icon: TravelExplore, also: 'google search console bing seo' }, { to: '/settings/redirects', name: 'Redirects', icon: AltRoute, also: 'old address' },
  ] },
  { to: '/activity', name: 'Activity', icon: History, also: 'log history who' },
  { to: '/profile', name: 'Profile', icon: Person, also: 'password username email account devices' },
];
/** Places that are not in the menu, for the search. */
export const MORE: { to: string; name: string; also: string }[] = [
  { to: '/posts/new', name: 'New post', also: 'write article' }, { to: '/newsletter?tab=mails', name: 'Sent mails', also: 'newsletter log failed delivery' }, { to: '/newsletter?tab=settings', name: 'Newsletter settings', also: 'weekly automatic confirm test mail' }, { to: '/comments?tab=likes', name: 'Likes and shares', also: 'engagement hearts' },
  { to: '/integrations#openai', name: 'OpenAI', also: 'ai key comment check' }, { to: '/integrations#recaptcha', name: 'Google reCAPTCHA', also: 'captcha robot key' }, { to: '/integrations#analytics', name: 'Google Analytics', also: 'visitors traffic measurement id' }, { to: '/integrations#imagekit', name: 'ImageKit', also: 'images cdn storage' }, { to: '/integrations#smtp', name: 'Email (SMTP)', also: 'mail server newsletter' }, { to: '/integrations#slack', name: 'Slack', also: 'messages token connect' },
];
