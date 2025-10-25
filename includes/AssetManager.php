<?php
/**
 * Asset Manager for BilliardBoard.com
 * Handles automatic versioning and cache busting for CSS/JS assets
 */

class AssetManager {
    private static $instance = null;
    private $assetsDir;
    private $versionedAssets = [];
    private $cacheFile;

    private function __construct() {
        $this->assetsDir = __DIR__ . '/../';
        $this->cacheFile = __DIR__ . '/../cache/asset_versions.json';
        $this->loadVersionCache();
    }

    public static function getInstance() {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    /**
     * Get versioned asset URL
     */
    public function asset($path) {
        $fullPath = $this->assetsDir . $path;
        
        if (!file_exists($fullPath)) {
            error_log("Asset not found: {$path}");
            return $path; // Return original path if file doesn't exist
        }

        // Check if we already have a cached version
        if (isset($this->versionedAssets[$path])) {
            $cachedHash = $this->versionedAssets[$path]['hash'];
            $cachedMtime = $this->versionedAssets[$path]['mtime'];
            $currentMtime = filemtime($fullPath);

            // If file hasn't changed, return cached version
            if ($currentMtime === $cachedMtime) {
                return $this->versionedAssets[$path]['url'];
            }
        }

        // Generate new hash and version
        $hash = $this->generateHash($fullPath);
        $extension = pathinfo($path, PATHINFO_EXTENSION);
        $basename = pathinfo($path, PATHINFO_FILENAME);
        $dirname = dirname($path);
        
        // Create versioned filename
        $versionedPath = $dirname . '/' . $basename . '.' . $hash . '.' . $extension;
        if ($dirname !== '.') {
            $versionedPath = $dirname . '/' . $basename . '.' . $hash . '.' . $extension;
        } else {
            $versionedPath = $basename . '.' . $hash . '.' . $extension;
        }

        // Copy file to versioned location
        $versionedFullPath = $this->assetsDir . $versionedPath;
        if (!file_exists($versionedFullPath)) {
            if (!copy($fullPath, $versionedFullPath)) {
                error_log("Failed to copy asset: {$path} to {$versionedPath}");
                return $path; // Return original if copy fails
            }
        }

        // Cache the version info
        $this->versionedAssets[$path] = [
            'url' => $versionedPath,
            'hash' => $hash,
            'mtime' => filemtime($fullPath)
        ];

        $this->saveVersionCache();

        return $versionedPath;
    }

    /**
     * Generate hash for file content
     */
    private function generateHash($filePath) {
        return substr(md5_file($filePath), 0, 8);
    }

    /**
     * Load version cache from file
     */
    private function loadVersionCache() {
        if (file_exists($this->cacheFile)) {
            $cache = json_decode(file_get_contents($this->cacheFile), true);
            if ($cache !== null) {
                $this->versionedAssets = $cache;
            }
        }
    }

    /**
     * Save version cache to file
     */
    private function saveVersionCache() {
        // Ensure cache directory exists
        $cacheDir = dirname($this->cacheFile);
        if (!is_dir($cacheDir)) {
            mkdir($cacheDir, 0755, true);
        }

        file_put_contents($this->cacheFile, json_encode($this->versionedAssets, JSON_PRETTY_PRINT));
    }

    /**
     * Clean up old versioned files
     */
    public function cleanup() {
        $currentHashes = [];
        foreach ($this->versionedAssets as $asset) {
            $currentHashes[] = $asset['hash'];
        }

        // Find all versioned files
        $pattern = $this->assetsDir . '*.{css,js}';
        $files = glob($pattern, GLOB_BRACE);
        
        foreach ($files as $file) {
            $filename = basename($file);
            // Check if it's a versioned file (contains hash pattern)
            if (preg_match('/\.[a-f0-9]{8}\.(css|js)$/', $filename)) {
                $hash = substr($filename, strrpos($filename, '.') - 8, 8);
                if (!in_array($hash, $currentHashes)) {
                    unlink($file);
                }
            }
        }
    }

    /**
     * Get asset URL for HTML output
     */
    public static function url($path) {
        return self::getInstance()->asset($path);
    }

    /**
     * Generate CSS link tag
     */
    public static function css($path, $attributes = []) {
        $url = self::url($path);
        $attrs = '';
        foreach ($attributes as $key => $value) {
            $attrs .= ' ' . $key . '="' . htmlspecialchars($value) . '"';
        }
        return '<link rel="stylesheet" href="' . htmlspecialchars($url) . '"' . $attrs . '>';
    }

    /**
     * Generate JS script tag
     */
    public static function js($path, $attributes = []) {
        $url = self::url($path);
        $attrs = '';
        foreach ($attributes as $key => $value) {
            $attrs .= ' ' . $key . '="' . htmlspecialchars($value) . '"';
        }
        return '<script src="' . htmlspecialchars($url) . '"' . $attrs . '></script>';
    }
}
?>




