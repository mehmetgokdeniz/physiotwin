import { Client } from 'minio';

const BUCKETS = [
  process.env.MINIO_BUCKET_MODELS_3D ?? 'physiotwin-models-3d',
  process.env.MINIO_BUCKET_MANUALS ?? 'physiotwin-manuals',
  process.env.MINIO_BUCKET_HEATMAPS ?? 'physiotwin-heatmaps',
  process.env.MINIO_BUCKET_ARTIFACTS ?? 'physiotwin-ml-artifacts'
];

async function main() {
  const client = new Client({
    endPoint: process.env.MINIO_ENDPOINT ?? '127.0.0.1',
    port: Number(process.env.MINIO_PORT ?? '9000'),
    useSSL: process.env.MINIO_USE_SSL === 'true',
    accessKey: process.env.MINIO_ACCESS_KEY ?? '',
    secretKey: process.env.MINIO_SECRET_KEY ?? ''
  });

  if (!process.env.MINIO_ACCESS_KEY || !process.env.MINIO_SECRET_KEY) {
    throw new Error('MINIO_ACCESS_KEY and MINIO_SECRET_KEY are required.');
  }

  for (const bucket of BUCKETS) {
    const exists = await client.bucketExists(bucket);
    if (!exists) {
      await client.makeBucket(bucket);
      console.log(`Created private bucket: ${bucket}`);
    } else {
      console.log(`Bucket already exists: ${bucket}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
