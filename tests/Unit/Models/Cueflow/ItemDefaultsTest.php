<?php

declare(strict_types=1);

namespace Tests\Unit\Models\Cueflow;

use App\Models\Cueflow\Scaletta;
use App\Models\Cueflow\Scene;
use PDO;
use PDOStatement;
use PHPUnit\Framework\TestCase;

class ItemDefaultsTest extends TestCase
{
    public function testScalettaItemWithoutOptionalFieldsUsesDatabaseDefaults(): void
    {
        $lookup = $this->createMock(PDOStatement::class);
        $lookup->method('fetchColumn')->willReturn(1);
        $insert = $this->createMock(PDOStatement::class);
        $insert->expects($this->once())->method('execute')->with($this->callback(
            fn(array $values): bool => $values[6] === 'normale' && $values[8] === 'esegui'
        ))->willReturn(true);
        $db = $this->createMock(PDO::class);
        $db->method('prepare')->willReturnCallback(fn(string $sql) => str_starts_with($sql, 'SELECT') ? $lookup : $insert);
        $db->method('lastInsertId')->willReturn('12');
        $this->assertSame(12, (new Scaletta($db))->add(7, ['tipo' => 'scene', 'scene_id' => 3]));
    }

    public function testSceneItemWithoutPriorityUsesNormalPriority(): void
    {
        $insert = $this->createMock(PDOStatement::class);
        $insert->expects($this->once())->method('execute')->with($this->callback(
            fn(array $values): bool => $values[8] === 'normale'
        ))->willReturn(true);
        $db = $this->createMock(PDO::class);
        $db->method('prepare')->willReturn($insert);
        $db->method('lastInsertId')->willReturn('13');
        $this->assertSame(13, (new Scene($db))->addItem(3, ['tipo' => 'note']));
    }
}
