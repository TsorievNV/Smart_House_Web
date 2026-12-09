-- Run on smart_traffic_indices_demo. The whole comparison ends with ROLLBACK.
ANALYZE smart_devices;
BEGIN;
SET LOCAL lock_timeout = '5s';
DROP INDEX idx_smart_devices_status_traffic_mean;

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title, traffic_mean
FROM smart_devices
WHERE status = 'published' AND traffic_mean <= 0.5
ORDER BY id;

CREATE INDEX idx_smart_devices_status_traffic_mean
    ON smart_devices (status, traffic_mean);

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title, traffic_mean
FROM smart_devices
WHERE status = 'published' AND traffic_mean <= 0.5
ORDER BY id;

ROLLBACK;
