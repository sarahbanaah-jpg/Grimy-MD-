import { updateParticipants } from '../../lib/utils/group.js';
export default {
  name: 'add',
  aliases: ['inviteuser'],
  category: 'group',
  description: 'Add people to the group by phone number.',
  usage: '{p}add <number with country code>',
  groupOnly: true,
  adminOnly: true,
  botAdmin: true,
  async run(ctx) {
    await updateParticipants(ctx, 'add', '➕ *Adding members...*');
  },
};
