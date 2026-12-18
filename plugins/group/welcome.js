import { welcomeCommand } from '../../lib/utils/welcome.js';

export default {
  name: 'welcome',
  aliases: ['setwelcome'],
  category: 'group',
  description: 'Turn welcome messages on/off and customize them.',
  usage: '{p}welcome on|off|set <text>|reset|preview',
  groupOnly: true,
  adminOnly: true,
  async run(ctx) {
    await welcomeCommand(ctx, 'welcome');
  },
};
