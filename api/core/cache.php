<?php
/**
 * API Response Cache System
 * Implements intelligent caching for API responses to reduce database load
 */

class APICache {
    private $cacheDir;
    private $defaultTTL = 300; // 5 minutes default cache time
    
    public function __construct($cacheDir = 'cache/api') {
        $this->cacheDir = $cacheDir;
        
        // Create cache directory if it doesn't exist
        if (!is_dir($this->cacheDir)) {
            mkdir($this->cacheDir, 0755, true);
        }
    }
    
    /**
     * Get cached response
     * @param string $key Cache key
     * @return array|null Cached data or null if not found/expired
     */
    public function get($key) {
        $cacheFile = $this->getCacheFile($key);
        
        if (!file_exists($cacheFile)) {
            return null;
        }
        
        $data = json_decode(file_get_contents($cacheFile), true);
        
        if (!$data || !isset($data['expires_at']) || $data['expires_at'] < time()) {
            // Cache expired or invalid
            $this->delete($key);
            return null;
        }
        
        return $data['data'];
    }
    
    /**
     * Set cached response
     * @param string $key Cache key
     * @param mixed $data Data to cache
     * @param int $ttl Time to live in seconds
     */
    public function set($key, $data, $ttl = null) {
        if ($ttl === null) {
            $ttl = $this->defaultTTL;
        }
        
        $cacheData = [
            'data' => $data,
            'expires_at' => time() + $ttl,
            'created_at' => time()
        ];
        
        $cacheFile = $this->getCacheFile($key);
        file_put_contents($cacheFile, json_encode($cacheData));
    }
    
    /**
     * Delete cached response
     * @param string $key Cache key
     */
    public function delete($key) {
        $cacheFile = $this->getCacheFile($key);
        if (file_exists($cacheFile)) {
            unlink($cacheFile);
        }
    }
    
    /**
     * Clear all cache
     */
    public function clear() {
        $files = glob($this->cacheDir . '/*');
        foreach ($files as $file) {
            if (is_file($file)) {
                unlink($file);
            }
        }
    }
    
    /**
     * Clean expired cache entries
     */
    public function cleanExpired() {
        $files = glob($this->cacheDir . '/*');
        $cleaned = 0;
        
        foreach ($files as $file) {
            if (is_file($file)) {
                $data = json_decode(file_get_contents($file), true);
                if (!$data || !isset($data['expires_at']) || $data['expires_at'] < time()) {
                    unlink($file);
                    $cleaned++;
                }
            }
        }
        
        return $cleaned;
    }
    
    /**
     * Generate cache key from parameters
     * @param string $endpoint API endpoint
     * @param array $params Query parameters
     * @return string Cache key
     */
    public function generateKey($endpoint, $params = []) {
        $key = $endpoint;
        if (!empty($params)) {
            ksort($params); // Sort for consistent keys
            $key .= '_' . md5(serialize($params));
        }
        return $key;
    }
    
    /**
     * Get cache file path
     * @param string $key Cache key
     * @return string File path
     */
    private function getCacheFile($key) {
        return $this->cacheDir . '/' . md5($key) . '.json';
    }
    
    /**
     * Get cache statistics
     * @return array Cache stats
     */
    public function getStats() {
        $files = glob($this->cacheDir . '/*');
        $totalFiles = count($files);
        $expiredFiles = 0;
        $totalSize = 0;
        
        foreach ($files as $file) {
            if (is_file($file)) {
                $totalSize += filesize($file);
                $data = json_decode(file_get_contents($file), true);
                if (!$data || !isset($data['expires_at']) || $data['expires_at'] < time()) {
                    $expiredFiles++;
                }
            }
        }
        
        return [
            'total_files' => $totalFiles,
            'expired_files' => $expiredFiles,
            'active_files' => $totalFiles - $expiredFiles,
            'total_size' => $totalSize,
            'cache_dir' => $this->cacheDir
        ];
    }
}
?>
