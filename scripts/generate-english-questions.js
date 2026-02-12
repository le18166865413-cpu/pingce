#!/usr/bin/env node

/**
 * 英语题目生成测试脚本
 */

async function generateQuestions() {
  const config = {
    count: 20,
    category: '',
    difficulty: '',
    batchSize: 5,
  };

  try {
    console.log('========================================');
    console.log('  英语题目生成脚本');
    console.log('========================================');
    console.log('');
    console.log('配置:');
    console.log(`  题目数量: ${config.count}`);
    console.log(`  每批数量: ${config.batchSize}`);
    console.log(`  预计批次: ${Math.ceil(config.count / config.batchSize)}`);
    console.log('');
    console.log('开始生成... (这可能需要 2-5 分钟)');
    console.log('');

    const response = await fetch('http://localhost:5000/api/questions/generate-english', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(config),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || '生成失败');
    }

    const result = await response.json();

    console.log('========================================');
    console.log('  生成完成！');
    console.log('========================================');
    console.log('');
    console.log(`成功生成: ${result.questions.length} 题`);
    console.log(`单选题验证: ${result.singleChoiceCount} 题`);
    console.log('');

    if (result.stats) {
      console.log('难度分布:');
      console.log(`  简单 (easy): ${result.stats.byDifficulty.easy} 题`);
      console.log(`  中等 (medium): ${result.stats.byDifficulty.medium} 题`);
      console.log(`  困难 (hard): ${result.stats.byDifficulty.hard} 题`);
      console.log('');
    }

    if (result.stats && result.stats.byCategory) {
      console.log('分类分布:');
      const categories = Object.entries(result.stats.byCategory).sort((a, b) => b[1] - a[1]);
      categories.slice(0, 5).forEach(([cat, count]) => {
        console.log(`  ${cat}: ${count} 题`);
      });
      console.log('');
    }

    console.log('前3道题目示例:');
    console.log('');
    result.questions.slice(0, 3).forEach((q, index) => {
      console.log(`--- 题目 ${index + 1} ---`);
      console.log(`分类: ${q.category} | 难度: ${q.difficulty} | 分值: ${q.score}`);
      console.log(`内容: ${q.content}`);
      console.log(`选项: ${q.options.join(' | ')}`);
      console.log(`正确答案: ${q.correctAnswer}`);
      console.log(`解析: ${q.explanation.substring(0, 80)}...`);
      console.log('');
    });

    // 自动导入
    console.log('========================================');
    console.log('  正在导入到数据库...');
    console.log('========================================');
    console.log('');

    const importResponse = await fetch('http://localhost:5000/api/questions/import', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ questions: result.questions }),
    });

    const importResult = await importResponse.json();

    if (importResult.success) {
      console.log(`✓ 导入成功: ${importResult.inserted}/${importResult.total} 题`);
      console.log('');
      console.log('========================================');
      console.log('  全部完成！');
      console.log('========================================');
      console.log('');
      console.log('提示：您可以通过以下方式查看生成的题目：');
      console.log('  1. 访问 http://localhost:5000/question-bank');
      console.log('  2. 筛选科目：英语');
      console.log('  3. 查看分类和难度分布');
    } else {
      console.error('✗ 导入失败:', importResult.error);
      console.log('');
      console.log('您可以手动导入：');
      console.log('  1. 将以下 JSON 保存到文件');
      console.log('  2. 访问 http://localhost:5000/admin/import-questions');
      console.log('  3. 在"批量导入"标签页粘贴 JSON 并导入');
      console.log('');
      console.log('JSON 数据:');
      console.log(JSON.stringify(result.questions, null, 2));
    }

  } catch (error) {
    console.error('');
    console.error('========================================');
    console.error('  发生错误！');
    console.error('========================================');
    console.error('');
    console.error('错误信息:', error.message);
    console.error('');
    console.error('可能的原因：');
    console.error('  1. 服务未启动（请运行 pnpm run dev）');
    console.error('  2. 网络连接问题');
    console.error('  3. LLM API 调用失败');
    console.error('');
    console.error('建议：');
    console.error('  - 检查服务是否正常运行');
    console.error('  - 尝试减少题目数量（如 count: 10）');
    console.error('  - 查看服务日志获取详细错误信息');
    process.exit(1);
  }
}

// 执行生成
generateQuestions();
