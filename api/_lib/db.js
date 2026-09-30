import { MongoClient } from 'mongodb';

// One client per serverless instance, reused between requests.
let clientPromise = null;
let indexesPromise = null;

/**
 * The app database, or null when MONGO_URI is not set or the database is unreachable.
 * Everything still works without a database, only caching, trending and saved data are skipped.
 */
export async function getDb() {
  const uri = process.env.MONGO_URI;
  if (!uri) return null;
  try {
    clientPromise ??= new MongoClient(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 6000 })
      .connect()
      .catch((err) => {
        clientPromise = null;
        throw err;
      });
    const client = await clientPromise;
    const db = client.db(process.env.MONGO_DB || 'github-explorer');
    indexesPromise ??= createIndexes(db).catch((err) => {
      indexesPromise = null;
      throw err;
    });
    await indexesPromise;
    return db;
  } catch (err) {
    console.error('Database unavailable:', err.message);
    return null;
  }
}

// Index problems are logged but never stop the app (some MongoDB-compatible servers lack TTL indexes).
async function createIndexes(db) {
  const results = await Promise.allSettled([
    // Cached GitHub responses remove themselves when they expire.
    db.collection('cache').createIndex({ expireAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection('searches').createIndex({ count: -1, lastAt: -1 }),
    // One trending "vote" per visitor per profile every few hours.
    db.collection('searchHits').createIndex({ at: 1 }, { expireAfterSeconds: 6 * 3600 }),
    db.collection('users').createIndex({ githubId: 1 }, { unique: true }),
    db.collection('favorites').createIndex({ userId: 1, kind: 1, key: 1 }, { unique: true }),
    db.collection('favorites').createIndex({ userId: 1, createdAt: -1 }),
  ]);
  for (const r of results) if (r.status === 'rejected') console.warn('Index not created:', r.reason?.message);
}
