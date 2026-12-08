<?php

declare(strict_types=1);

namespace Tests\Unit\Models\Cueflow;

use App\Models\Cueflow\Scene;
use PDO;
use PDOStatement;
use PHPUnit\Framework\TestCase;

class SceneFileStatusTest extends TestCase
{
    public function testReportsFileExistenceForSceneResources(): void
    {
        $stmt = $this->createMock(PDOStatement::class);
        $stmt->method('fetchAll')->willReturn([
            ['file_path' => __FILE__, 'config' => null],
            ['file_path' => '/missing-cueflow-test/file.mp4', 'config' => null],
            ['file_path' => null, 'config' => '{"file_path":"/missing-cueflow-test/saver.png"}'],
            ['file_path' => 'https://example.com/video.mp4', 'config' => null],
        ]);
        $db = $this->createMock(PDO::class);
        $db->method('prepare')->willReturn($stmt);
        $items = (new Scene($db))->items(1);
        $this->assertTrue($items[0]['file_exists']);
        $this->assertFalse($items[1]['file_exists']);
        $this->assertFalse($items[2]['file_exists']);
        $this->assertNull($items[3]['file_exists']);
    }
}
