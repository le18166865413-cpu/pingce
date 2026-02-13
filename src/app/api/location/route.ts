import { NextRequest, NextResponse } from 'next/server';

// 简单的内存缓存（用于减少API调用）
const locationCache = new Map<string, { data: any, timestamp: number }>();
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24小时缓存

export async function GET(request: NextRequest) {
  try {
    // 获取客户端IP地址
    const forwarded = request.headers.get('x-forwarded-for');
    const realIp = request.headers.get('x-real-ip');
    const ip = forwarded?.split(',')[0]?.trim() || realIp || '127.0.0.1';

    // 如果是本地IP，返回空数据
    if (ip === '127.0.0.1' || ip === 'localhost' || ip === '::1' || ip.startsWith('192.168.') || ip.startsWith('10.')) {
      return NextResponse.json({
        success: true,
        data: {
          ip: ip,
          country: '',
          province: '',
          city: '',
          message: '本地IP，无法定位'
        }
      });
    }

    console.log('获取位置信息，IP:', ip);

    // 检查缓存
    const cached = locationCache.get(ip);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      console.log('使用缓存的IP位置信息:', cached.data);
      return NextResponse.json({
        success: true,
        data: cached.data
      });
    }

    // 使用淘宝IP查询接口（更准确）
    let response;
    let data;
    
    try {
      response = await fetch(`https://ip.taobao.com/outGetIpInfo?ip=${ip}&accessKey=alibaba-inc`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      data = await response.json();
    } catch (fetchError) {
      console.error('淘宝IP接口调用失败:', fetchError);
      // 返回成功但为空的数据
      return NextResponse.json({
        success: true,
        data: {
          ip: ip,
          country: '',
          province: '',
          city: '',
          message: '网络异常，请稍后重试'
        }
      });
    }

    console.log('IP查询结果:', JSON.stringify(data));

    // 检查是否超限
    if (data.msg && data.msg.includes('over max qps')) {
      console.warn('淘宝IP接口QPS超限');
      return NextResponse.json({
        success: true,
        data: {
          ip: ip,
          country: '',
          province: '',
          city: '',
          message: '查询频率过高，请稍后再试'
        }
      });
    }

    if (data.code === 0 && data.data) {
      // 淘宝API返回的数据结构
      const country = data.data.country || '';
      const region = data.data.region || ''; // 省份
      const city = data.data.city || ''; // 城市

      // 映射省份名称到我们的标准省份列表
      const provinceMap: Record<string, string> = {
        '北京市': '北京',
        '上海市': '上海',
        '天津市': '天津',
        '重庆市': '重庆',
        '河北省': '河北',
        '山西省': '山西',
        '内蒙古自治区': '内蒙古',
        '辽宁省': '辽宁',
        '吉林省': '吉林',
        '黑龙江省': '黑龙江',
        '江苏省': '江苏',
        '浙江省': '浙江',
        '安徽省': '安徽',
        '福建省': '福建',
        '江西省': '江西',
        '山东省': '山东',
        '河南省': '河南',
        '湖北省': '湖北',
        '湖南省': '湖南',
        '广东省': '广东',
        '广西壮族自治区': '广西',
        '海南省': '海南',
        '四川省': '四川',
        '贵州省': '贵州',
        '云南省': '云南',
        '西藏自治区': '西藏',
        '陕西省': '陕西',
        '甘肃省': '甘肃',
        '青海省': '青海',
        '宁夏回族自治区': '宁夏',
        '新疆维吾尔自治区': '新疆',
        '香港': '香港',
        '澳门': '澳门',
        '台湾': '台湾',
        'Beijing': '北京',
        'Shanghai': '上海',
        'Tianjin': '天津',
        'Chongqing': '重庆',
        'Zhejiang': '浙江',
        'Jiangsu': '江苏',
        'Guangdong': '广东',
        'Shandong': '山东',
        'Henan': '河南',
        'Sichuan': '四川',
        'Hubei': '湖北',
        'Hunan': '湖南',
        'Hebei': '河北',
        'Fujian': '福建',
        'Anhui': '安徽',
        'Liaoning': '辽宁',
        'Heilongjiang': '黑龙江',
        'Jiangxi': '江西',
        'Shaanxi': '陕西',
        'Shanxi': '山西',
        'Guangxi': '广西',
        'Yunnan': '云南',
        'Guizhou': '贵州',
        'Jilin': '吉林',
        'Gansu': '甘肃',
        'Ningxia': '宁夏',
        'Xinjiang': '新疆',
        'Inner Mongolia': '内蒙古',
        'Tibet': '西藏',
        'Hainan': '海南',
        'Qinghai': '青海',
      };

      console.log('原始省份名称:', region);

      // 映射到标准省份名称
      let province = region;
      if (province && provinceMap[province]) {
        province = provinceMap[province];
        console.log('映射后省份:', province);
      }

      const result = {
        ip: ip,
        country: country,
        province: province,
        city: city,
      };

      // 缓存结果
      locationCache.set(ip, {
        data: result,
        timestamp: Date.now()
      });

      return NextResponse.json({
        success: true,
        data: result
      });
    } else {
      // 如果查询失败，返回成功但为空的数据
      return NextResponse.json({
        success: true,
        data: {
          ip: ip,
          country: '',
          province: '',
          city: '',
          message: '定位失败: ' + (data.msg || '未知错误')
        }
      });
    }
  } catch (error) {
    console.error('Error getting location:', error);
    // 返回成功但为空的数据，避免前端报错
    return NextResponse.json({
      success: true,
      data: {
        ip: '',
        country: '',
        province: '',
        city: '',
        message: '服务异常'
      }
    });
  }
}
