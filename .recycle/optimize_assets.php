<?php
/**
 * Asset Optimization Script
 * Bundles and minifies JavaScript files for better performance
 */

class AssetOptimizer {
    private $sourceDir;
    private $outputDir;
    private $jsFiles = [
        'main-complete.js',
        'ui-complete.js', 
        'api-complete.js',
        'validation-complete.js',
        'utils-complete.js'
    ];
    
    public function __construct($sourceDir = '.', $outputDir = 'dist') {
        $this->sourceDir = $sourceDir;
        $this->outputDir = $outputDir;
        
        // Create output directory
        if (!is_dir($this->outputDir)) {
            mkdir($this->outputDir, 0755, true);
        }
    }
    
    /**
     * Optimize all assets
     */
    public function optimizeAll() {
        echo "🚀 ASSET OPTIMIZATION\n";
        echo "====================\n\n";
        
        $this->optimizeJavaScript();
        $this->optimizeCSS();
        $this->generateManifest();
        
        echo "\n✅ Asset optimization complete!\n";
    }
    
    /**
     * Bundle and minify JavaScript files
     */
    private function optimizeJavaScript() {
        echo "📦 Optimizing JavaScript files...\n";
        
        $bundledContent = '';
        $totalSize = 0;
        
        foreach ($this->jsFiles as $file) {
            $filePath = $this->sourceDir . '/' . $file;
            if (file_exists($filePath)) {
                $content = file_get_contents($filePath);
                $size = strlen($content);
                $totalSize += $size;
                
                echo "  ✅ {$file} ({$this->formatBytes($size)})\n";
                
                // Add file header
                $bundledContent .= "\n/* ===== {$file} ===== */\n";
                $bundledContent .= $content . "\n";
            } else {
                echo "  ❌ {$file} not found\n";
            }
        }
        
        // Minify the bundled content
        $minifiedContent = $this->minifyJavaScript($bundledContent);
        $minifiedSize = strlen($minifiedContent);
        
        // Save bundled and minified files
        file_put_contents($this->outputDir . '/app-bundle.js', $bundledContent);
        file_put_contents($this->outputDir . '/app-bundle.min.js', $minifiedContent);
        
        $savings = $totalSize - $minifiedSize;
        $savingsPercent = round(($savings / $totalSize) * 100, 1);
        
        echo "\n📊 JavaScript Optimization Results:\n";
        echo "  Original size: {$this->formatBytes($totalSize)}\n";
        echo "  Minified size: {$this->formatBytes($minifiedSize)}\n";
        echo "  Space saved: {$this->formatBytes($savings)} ({$savingsPercent}%)\n";
        echo "  Files created: app-bundle.js, app-bundle.min.js\n\n";
    }
    
    /**
     * Optimize CSS files
     */
    private function optimizeCSS() {
        echo "🎨 Optimizing CSS files...\n";
        
        $cssFiles = [
            'app.0c190c09.css',
            'app.css',
            'styles.css'
        ];
        
        $bundledCSS = '';
        $totalSize = 0;
        
        foreach ($cssFiles as $file) {
            $filePath = $this->sourceDir . '/' . $file;
            if (file_exists($filePath)) {
                $content = file_get_contents($filePath);
                $size = strlen($content);
                $totalSize += $size;
                
                echo "  ✅ {$file} ({$this->formatBytes($size)})\n";
                
                $bundledCSS .= "\n/* ===== {$file} ===== */\n";
                $bundledCSS .= $content . "\n";
            } else {
                echo "  ❌ {$file} not found\n";
            }
        }
        
        // Minify CSS
        $minifiedCSS = $this->minifyCSS($bundledCSS);
        $minifiedSize = strlen($minifiedCSS);
        
        file_put_contents($this->outputDir . '/app-bundle.css', $bundledCSS);
        file_put_contents($this->outputDir . '/app-bundle.min.css', $minifiedCSS);
        
        $savings = $totalSize - $minifiedSize;
        $savingsPercent = round(($savings / $totalSize) * 100, 1);
        
        echo "\n📊 CSS Optimization Results:\n";
        echo "  Original size: {$this->formatBytes($totalSize)}\n";
        echo "  Minified size: {$this->formatBytes($minifiedSize)}\n";
        echo "  Space saved: {$this->formatBytes($savings)} ({$savingsPercent}%)\n";
        echo "  Files created: app-bundle.css, app-bundle.min.css\n\n";
    }
    
    /**
     * Generate asset manifest
     */
    private function generateManifest() {
        echo "📋 Generating asset manifest...\n";
        
        $manifest = [
            'version' => date('Y-m-d-H-i-s'),
            'generated_at' => time(),
            'assets' => [
                'js' => [
                    'bundle' => 'app-bundle.js',
                    'bundle_min' => 'app-bundle.min.js'
                ],
                'css' => [
                    'bundle' => 'app-bundle.css', 
                    'bundle_min' => 'app-bundle.min.css'
                ]
            ],
            'optimization' => [
                'js_files' => $this->jsFiles,
                'compression' => 'gzip',
                'caching' => 'browser_cache'
            ]
        ];
        
        file_put_contents($this->outputDir . '/manifest.json', json_encode($manifest, JSON_PRETTY_PRINT));
        echo "  ✅ manifest.json created\n";
    }
    
    /**
     * Minify JavaScript
     */
    private function minifyJavaScript($content) {
        // Basic JavaScript minification
        $content = preg_replace('/\/\*.*?\*\//s', '', $content); // Remove block comments
        $content = preg_replace('/\/\/.*$/m', '', $content); // Remove line comments
        $content = preg_replace('/\s+/', ' ', $content); // Collapse whitespace
        $content = preg_replace('/;\s*}/', '}', $content); // Remove semicolons before }
        $content = trim($content);
        
        return $content;
    }
    
    /**
     * Minify CSS
     */
    private function minifyCSS($content) {
        // Basic CSS minification
        $content = preg_replace('/\/\*.*?\*\//s', '', $content); // Remove comments
        $content = preg_replace('/\s+/', ' ', $content); // Collapse whitespace
        $content = preg_replace('/;\s*}/', '}', $content); // Remove semicolons before }
        $content = preg_replace('/\s*{\s*/', '{', $content); // Remove spaces around {
        $content = preg_replace('/;\s*/', ';', $content); // Remove spaces after semicolons
        $content = trim($content);
        
        return $content;
    }
    
    /**
     * Format bytes to human readable
     */
    private function formatBytes($bytes, $precision = 2) {
        $units = ['B', 'KB', 'MB', 'GB'];
        
        for ($i = 0; $bytes > 1024 && $i < count($units) - 1; $i++) {
            $bytes /= 1024;
        }
        
        return round($bytes, $precision) . ' ' . $units[$i];
    }
}

// Run optimization if called directly
if (basename(__FILE__) == basename($_SERVER['SCRIPT_NAME'])) {
    $optimizer = new AssetOptimizer();
    $optimizer->optimizeAll();
}
?>
