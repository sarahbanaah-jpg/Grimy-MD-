import { updateParticipants } from '../../lib/utils/group.js';
export default {
  name: 'promote',
  aliases: ['admin'],
  category: 'group',
  description: 'Make members group admins.',
  usage: '{p}promote @user  (or reply to a message)',
  groupOnly: true,
  adminOnly: true,
  botAdmin: true,
  async run(ctx) {
    await updateParticipants(ctx, 'promote', '⬆️ *Promoting members...*');
  },
};
