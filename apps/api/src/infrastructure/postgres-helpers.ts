import type { Pool, PoolClient } from 'pg';
import { StoreError } from '../domain/errors.js';

export * from './postgres-mappers.js';

function mapPgError(err: unknown): never {
  if (err instanceof StoreError) throw err;
  if (err && typeof err === 'object' && 'code' in err) {
    const code = (err as { code?: unknown }).code;
    if (code === '23P01') {
      throw new StoreError(409, 'Requested time slot conflicts with an existing booking or block');
    }
    if (code === '23505') {
      throw new StoreError(409, 'Duplicate resource conflict');
    }
  }
  throw err;
}

/**
 * Executes queries inside a transaction with RLS tenant isolation configured locally.
 */
export async function withTenantTx<T>(
  pool: Pool,
  tenantId: string,
  work: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.current_tenant_id', $1, true)", [tenantId]);
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    mapPgError(err);
  } finally {
    client.release();
  }
}
