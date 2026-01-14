import { NextRequest, NextResponse } from 'next/server';
import { S3Storage } from 'coze-coding-dev-sdk';

// 初始化 S3Storage - 使用默认配置
let storage: S3Storage | null = null;

// 打印环境变量信息（调试用）
console.log('环境变量检查:');
console.log('COZE_BUCKET_ENDPOINT_URL:', process.env.COZE_BUCKET_ENDPOINT_URL ? '已设置' : '未设置');
console.log('COZE_BUCKET_NAME:', process.env.COZE_BUCKET_NAME || '使用默认值 questions');

try {
  storage = new S3Storage({
    bucketName: process.env.COZE_BUCKET_NAME || 'questions',
    region: 'cn-beijing',
  });
  console.log('S3Storage 初始化成功');
} catch (error) {
  console.error('S3Storage 初始化失败:', error);
}

export async function POST(request: NextRequest) {
  try {
    console.log('开始处理上传请求...');

    if (!storage) {
      console.error('对象存储未初始化');
      return NextResponse.json(
        { error: '对象存储服务未就绪，请联系管理员' },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    console.log('接收到文件:', file?.name, file?.type, file?.size);

    if (!file) {
      return NextResponse.json(
        { error: '没有找到文件' },
        { status: 400 }
      );
    }

    // 验证文件类型
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      console.log('文件类型不匹配:', file.type);
      return NextResponse.json(
        { error: '不支持的文件类型，请上传图片文件' },
        { status: 400 }
      );
    }

    // 验证文件大小（限制为 10MB）
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      console.log('文件大小超限:', file.size);
      return NextResponse.json(
        { error: '文件大小超过限制，最大支持 10MB' },
        { status: 400 }
      );
    }

    // 将文件转换为 Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    console.log('文件转换完成，大小:', buffer.length);

    // 清理文件名：移除空格和特殊字符，只保留字母、数字、点、下划线、短横线
    const originalName = file.name;
    const fileExt = originalName.split('.').pop() || 'jpg';
    const cleanName = originalName.replace(/\.[^/.]+$/, '') // 移除扩展名
      .replace(/[^a-zA-Z0-9._-]/g, '_') // 替换非法字符为下划线
      .replace(/_+/g, '_') // 多个连续下划线替换为单个
      .replace(/^_|_$/g, ''); // 移除开头和结尾的下划线

    const timestamp = Date.now();
    const fileName = `questions/${cleanName}_${timestamp}.${fileExt}`;
    console.log('准备上传文件:', fileName, '原始文件名:', originalName);

    // 上传到对象存储
    const fileKey = await storage.uploadFile({
      fileContent: buffer,
      fileName: fileName,
      contentType: file.type,
    });

    console.log('文件上传成功, key:', fileKey);

    // 生成访问 URL（有效期 7 天）
    const imageUrl = await storage.generatePresignedUrl({
      key: fileKey,
      expireTime: 7 * 24 * 60 * 60, // 7 天
    });

    console.log('访问 URL 生成成功');

    return NextResponse.json({
      success: true,
      fileKey,
      imageUrl,
      fileName: file.name,
      fileSize: file.size,
    });
  } catch (error) {
    console.error('上传失败详细错误:', error);
    console.error('错误堆栈:', error instanceof Error ? error.stack : 'No stack trace');

    // 返回更详细的错误信息
    return NextResponse.json(
      {
        error: '上传失败，请稍后重试',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
