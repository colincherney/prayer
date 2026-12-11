// The notification functions are started by the database scheduler, never by the app. The gateway only checks that the
// caller holds a valid project JWT, and the app's public key is one, so each function also has to check that the
// caller is the scheduler. Returns true when the request carries the service key or the scheduler's stored key.
export async function isScheduler(
  req: Request,
  // deno-lint-ignore no-explicit-any
  admin: any,
  serviceKey: string,
): Promise<boolean> {
  const authorization = req.headers.get('Authorization');
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!token) return false;
  if (token === serviceKey) return true;
  // The scheduler can hold a different, still valid service key: it must match the stored one exactly.
  const configured = await admin.from('notifications_config').select('service_role_key').eq('id', 1).maybeSingle();
  if (configured.error) return false;
  return !!configured.data?.service_role_key && token === configured.data.service_role_key;
}
