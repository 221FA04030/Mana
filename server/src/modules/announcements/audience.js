/**
 * Who an announcement is for, as a filter on User. Suspended accounts get nothing: they could not read it. Whoever
 * sends it knows what it says, so they are left out unless they chose themselves by name.
 */
export function audienceFilter({ kind, role, locality, userIds }, senderId) {
  const chosen = {
    everyone: {},
    role: { role },
    locality: { locality },
    people: { _id: { $in: userIds ?? [] } },
  }[kind];
  return {
    ...(kind !== 'people' && { _id: { $ne: senderId } }),
    ...chosen,
    status: { $ne: 'suspended' },
  };
}
