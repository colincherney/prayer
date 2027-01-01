export function notificationDestination(data: Record<string, unknown> = {}) {
  if (data.type === 'group_prayer' && typeof data.group_id === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(data.group_id)) {
    return { pathname: '/group/[id]' as const, params: { id: data.group_id } };
  }
  if (data.type === 'reflection' || data.type === 'social_proof' || data.type === 'prayer_reflection_reminder') {
    return '/myPrayers' as const;
  }
  if (data.type === 'daily_reminder') return '/' as const;
  // The morning nudge the phone sets for itself (src/games/nudge.ts).
  if (data.type === 'manna') return '/games/manna' as const;
  if (data.type === 'subscription_reminder') return '/store' as const;
  // Seasonal event reminders open their own event (the Long Winter's came before event_id was sent).
  if (data.type === 'winter_event') return data.event_id === 'swamp-king-2027' ? ('/swamp' as const) : data.event_id === 'sword-2027' ? ('/sword' as const) : data.event_id === 'beloved-2027' ? ('/beloved' as const) : ('/winter' as const);
  return null;
}
