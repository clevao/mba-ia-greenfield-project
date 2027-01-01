// Tests share the development infrastructure but not its data.
process.env.STORAGE_BUCKET = 'streamtube-test';
// Presigned URLs are consumed by the tests, which run inside the Docker network.
process.env.STORAGE_PUBLIC_ENDPOINT = 'http://storage:8333';
// Keeps test jobs away from a worker running against the development queue.
process.env.QUEUE_PREFIX = 'test';
