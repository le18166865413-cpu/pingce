import { NextResponse } from 'next/server';
import { S3Storage } from 'coze-coding-dev-sdk';

let storage: S3Storage | null = null;

try {
  storage = new S3Storage({
    bucketName: process.env.COZE_BUCKET_NAME || 'questions',
    region: 'cn-beijing',
  });
} catch (error) {
  console.error('S3Storage 初始化失败:', error);
}

export async function GET() {
  try {
    if (!storage) {
      return NextResponse.json(
        { success: false, error: '对象存储未初始化' },
        { status: 500 }
      );
    }

    // 测试上传一个简单的文本文件
    const testContent = Buffer.from('测试文件内容');
    const fileName = `test/test_${Date.now()}.txt`;

    console.log('开始测试上传...');
    const fileKey = await storage.uploadFile({
      fileContent: testContent,
      fileName: fileName,
      contentType: 'text/plain',
    });

    console.log('测试上传成功, key:', fileKey);

    // 尝试生成访问 URL
    const url = await storage.generatePresignedUrl({
      key: fileKey,
      expireTime: 60, // 1分钟
    });

    console.log('URL 生成成功:', url);

    return NextResponse.json({
      success: true,
      message: '对象存储测试成功',
      fileKey,
      url,
    });
  } catch (error) {
    console.error('测试失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: '对象存储测试失败',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
