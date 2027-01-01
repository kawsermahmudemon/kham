import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { z } from 'zod';

/** A refusal the page can explain. `code` is looked up in the page's own language. */
export class Refusal extends Error {
  constructor(readonly status: ContentfulStatusCode, readonly code: string) {
    super(code);
  }
}

export async function body<S extends z.ZodType>(c: Context, schema: S): Promise<z.infer<S>> {
  const raw: unknown = await c.req.json().catch(() => null);
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new Refusal(400, 'invalid');
  return parsed.data;
}
