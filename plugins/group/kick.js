import { updateParticipants } from '../../lib/utils/group.js';
export default {
  name: 'kick',
  aliases: ['remove'],
  category: 'group',
  description: 'Remove members from the group.',
  usage: '{p}kick @user  (or reply to a message, or type a number)',
  groupOnly: true,
  adminOnly: true,
  botAdmin: true,
  async run(ctx) {
    await updateParticipants(ctx, 'remove', '👢 *Removing members...*');
  },
};
