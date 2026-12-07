// Built-in list of well-known apps per category. Used to suggest alternatives; the comparison itself is run live.
export const CATS = [
  { id: 'Video meetings', re: /video ?conferenc|videotelephony|video call|web ?conferenc|online meeting|meeting platform/i, apps: ['Zoom', 'Google Meet', 'Microsoft Teams', 'Webex'] },
  { id: 'Team chat', re: /team (chat|communication|messaging)|business chat|instant messag|workplace (chat|messag)|chat (app|platform)|channels/i, apps: ['Slack', 'Microsoft Teams', 'Discord', 'Google Chat'] },
  { id: 'Project management', re: /project management|task management|work management|issue track|kanban|work tracking/i, apps: ['Asana', 'Trello', 'Linear', 'Jira'] },
  { id: 'Code hosting', re: /code hosting|version control|source code|repositor|git hosting|software development platform/i, apps: ['GitHub', 'GitLab', 'Bitbucket'] },
  { id: 'Docs and notes', re: /note-?taking|wiki|knowledge base|workspace app|productivity software|collaborative (workspace|software)|documentation/i, apps: ['Notion', 'Confluence', 'Coda', 'Evernote'] },
  { id: 'Email', re: /e-?mail (service|client)|webmail|email provider/i, apps: ['Gmail', 'Outlook.com', 'Yahoo Mail'] },
  { id: 'Spreadsheets and databases', re: /spreadsheet|database|no-?code|low-?code/i, apps: ['Airtable', 'Google Sheets', 'Smartsheet'] },
  { id: 'Scheduling', re: /scheduling|appointment|calendar/i, apps: ['Calendly', 'Cal.com', 'Google Calendar'] },
  { id: 'CRM', re: /customer relationship|\bCRM\b|sales (software|platform)/i, apps: ['Salesforce', 'HubSpot', 'Pipedrive'] },
  { id: 'E-commerce', re: /e-?commerce|online store|online shop/i, apps: ['Shopify', 'WooCommerce', 'BigCommerce'] },
  { id: 'Social network', re: /social (network|media)|professional network|microblog/i, apps: ['LinkedIn', 'X (Twitter)', 'Facebook'] },
  { id: 'E-signature', re: /e-?signature|electronic signature/i, apps: ['DocuSign', 'Dropbox Sign', 'PandaDoc'] },
  { id: 'Payments', re: /payment (processing|platform|service)|payments company/i, apps: ['Stripe', 'PayPal', 'Square'] },
  { id: 'Customer support', re: /help ?desk|customer (support|service) (software|platform)|ticketing/i, apps: ['Zendesk', 'Freshdesk', 'Intercom'] },
  { id: 'File storage', re: /cloud storage|file hosting|file sharing|file synchron/i, apps: ['Dropbox', 'Google Drive', 'Box', 'OneDrive'] },
];
export function detectCategory(text) {
  for (const c of CATS) if (c.re.test(text || '')) return c;
  return null;
}
export function alternativesFor(cat, name) {
  if (!cat) return [];
  const self = name.toLowerCase();
  return cat.apps.filter(a => !self.includes(a.toLowerCase().split(' ')[0]) && !a.toLowerCase().includes(self)).slice(0, 4);
}
export const knownCategory = name => CATS.find(c => c.apps.some(a => a.toLowerCase() === String(name).trim().toLowerCase())) || null;
// Docs host for apps whose name does not match their domain or that live under a bigger company site.
export const DOMAIN_HINTS = { 'microsoft teams': 'microsoft.com', 'google chat': 'google.com', 'google meet': 'google.com', 'outlook.com': 'microsoft.com', 'onedrive': 'microsoft.com', 'yahoo mail': 'yahoo.com', 'x (twitter)': 'x.com', 'google sheets': 'google.com', 'google drive': 'google.com', 'google calendar': 'google.com', 'jira': 'atlassian.com', 'confluence': 'atlassian.com', 'bitbucket': 'atlassian.com', 'facebook': 'facebook.com', 'webex': 'webex.com', 'cal.com': 'cal.com' };
// Official OAuth and review pages for the built-in alternatives, used as starting points for live research.
export const DOCS_URLS = {
 "microsoft teams": [
  "https://learn.microsoft.com/en-us/graph/auth-v2-user",
  "https://learn.microsoft.com/en-us/microsoftteams/platform/concepts/deploy-and-publish/appsource/publish",
  "https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview"
 ],
 "google chat": [
  "https://developers.google.com/workspace/chat/authenticate-authorize",
  "https://support.google.com/cloud/answer/13464321"
 ],
 "google meet": [
  "https://developers.google.com/workspace/meet/api/guides/authenticate-authorize",
  "https://support.google.com/cloud/answer/13464321"
 ],
 "zoom": [
  "https://developers.zoom.us/docs/integrations/oauth/"
 ],
 "discord": [
  "https://discord.com/developers/docs/topics/oauth2"
 ],
 "webex": [
  "https://developer.webex.com/docs/integrations"
 ],
 "asana": [
  "https://developers.asana.com/docs/oauth"
 ],
 "trello": [
  "https://developer.atlassian.com/cloud/trello/guides/rest-api/authorization/"
 ],
 "jira": [
  "https://developer.atlassian.com/cloud/jira/platform/oauth-2-3lo-apps/"
 ],
 "linear": [
  "https://linear.app/developers/oauth-2-0-authentication"
 ],
 "gitlab": [
  "https://docs.gitlab.com/ee/api/oauth2.html"
 ],
 "bitbucket": [
  "https://developer.atlassian.com/cloud/bitbucket/oauth-2/"
 ],
 "confluence": [
  "https://developer.atlassian.com/cloud/confluence/oauth-2-3lo-apps/"
 ],
 "coda": [
  "https://coda.io/developers/apis/v1"
 ],
 "evernote": [
  "https://dev.evernote.com/doc/articles/authentication.php"
 ],
 "outlook.com": [
  "https://learn.microsoft.com/en-us/graph/auth-v2-user"
 ],
 "yahoo mail": [
  "https://developer.yahoo.com/oauth2/guide/"
 ],
 "google sheets": [
  "https://developers.google.com/workspace/sheets/api/scopes"
 ],
 "smartsheet": [
  "https://developers.smartsheet.com/api/smartsheet/guides/advanced-topics/oauth"
 ],
 "airtable": [
  "https://airtable.com/developers/web/guides/oauth-integrations"
 ],
 "cal.com": [
  "https://cal.com/docs/api-reference/v2/introduction"
 ],
 "google calendar": [
  "https://developers.google.com/workspace/calendar/api/auth"
 ],
 "salesforce": [
  "https://help.salesforce.com/s/articleView?id=sf.connected_app_overview.htm"
 ],
 "hubspot": [
  "https://developers.hubspot.com/docs/api/oauth-quickstart-guide"
 ],
 "pipedrive": [
  "https://pipedrive.readme.io/docs/marketplace-oauth-authorization"
 ],
 "shopify": [
  "https://shopify.dev/docs/apps/build/authentication-authorization"
 ],
 "woocommerce": [
  "https://woocommerce.github.io/woocommerce-rest-api-docs/#authentication"
 ],
 "bigcommerce": [
  "https://developer.bigcommerce.com/docs/start/authentication"
 ],
 "x (twitter)": [
  "https://docs.x.com/resources/fundamentals/authentication/oauth-2-0/authorization-code"
 ],
 "facebook": [
  "https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow"
 ],
 "docusign": [
  "https://developers.docusign.com/platform/auth/authcode/"
 ],
 "pandadoc": [
  "https://developers.pandadoc.com/reference/about"
 ],
 "stripe": [
  "https://docs.stripe.com/stripe-apps/api-authentication/oauth"
 ],
 "paypal": [
  "https://developer.paypal.com/api/rest/authentication/"
 ],
 "square": [
  "https://developer.squareup.com/docs/oauth-api/overview"
 ],
 "freshdesk": [
  "https://developers.freshdesk.com/api/#authentication"
 ],
 "intercom": [
  "https://developers.intercom.com/docs/build-an-integration/learn-more/authentication/setting-up-oauth"
 ],
 "dropbox": [
  "https://www.dropbox.com/developers/reference/oauth-guide"
 ],
 "google drive": [
  "https://developers.google.com/workspace/drive/api/guides/api-specific-auth"
 ],
 "box": [
  "https://developer.box.com/guides/authentication/oauth2/"
 ],
 "onedrive": [
  "https://learn.microsoft.com/en-us/onedrive/developer/rest-api/getting-started/graph-oauth"
 ]
};
