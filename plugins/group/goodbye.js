import { welcomeCommand } from '../../lib/utils/welcome.js';

export default {
  name: 'goodbye',
  aliases: ['setgoodbye'],
  category: 'group',
  description: 'Turn goodbye messages on/off and customize them.',
  usage: '{p}goodbye on|off|set <text>|reset|preview',
  groupOnly: true,
  adminOnly: true,
  async run(ctx) {
    await welcomeCommand(ctx, 'goodbye');
  },
};
