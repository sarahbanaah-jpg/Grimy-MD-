import { updateParticipants } from '../../lib/utils/group.js';
export default {
  name: 'demote',
  aliases: ['unadmin'],
  category: 'group',
  description: 'Remove admin rights from members.',
  usage: '{p}demote @user  (or reply to a message)',
  groupOnly: true,
  adminOnly: true,
  botAdmin: true,
  async run(ctx) {
    await updateParticipants(ctx, 'demote', '⬇️ *Demoting members...*');
  },
};
