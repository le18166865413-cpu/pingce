'use client';

import { useState, Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { BookOpen, ArrowRight, User, GraduationCap, MapPin, Building2, Award } from 'lucide-react';

function StudentInfoContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mode = searchParams.get('mode') || '60';
  
  const [loading, setLoading] = useState(false);
  const [locationInfo, setLocationInfo] = useState<{ip: string, message?: string} | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    grade: '',
    subject: '数学',
    province: '',
    city: '',
    school: '',
    recentScore: '',
    scoreType: '期中考试',
  });
  
  const grades = ['高一', '高二', '高三'];
  const subjects = ['数学', '物理', '化学', '英语', '地理'];
  const provinces = ['北京', '上海', '天津', '重庆', '河北', '山西', '内蒙古', '辽宁', '吉林', '黑龙江', '江苏', '浙江', '安徽', '福建', '江西', '山东', '河南', '湖北', '湖南', '广东', '广西', '海南', '四川', '贵州', '云南', '西藏', '陕西', '甘肃', '青海', '宁夏', '新疆'];
  const scoreTypes = ['期中考试', '期末考试', '月考', '模拟考试'];
  
  const cities: Record<string, string[]> = {
    '北京': ['东城区', '西城区', '朝阳区', '海淀区', '丰台区', '石景山区', '通州区', '顺义区', '昌平区', '大兴区', '房山区', '门头沟区', '平谷区', '怀柔区', '密云区', '延庆区'],
    '上海': ['黄浦区', '徐汇区', '长宁区', '静安区', '普陀区', '虹口区', '杨浦区', '浦东新区', '闵行区', '宝山区', '嘉定区', '金山区', '松江区', '青浦区', '奉贤区', '崇明区'],
    '天津': ['和平区', '河东区', '河西区', '南开区', '河北区', '红桥区', '东丽区', '西青区', '津南区', '北辰区', '武清区', '宝坻区', '滨海新区', '宁河区', '静海区', '蓟州区'],
    '重庆': ['万州区', '涪陵区', '渝中区', '大渡口区', '江北区', '沙坪坝区', '九龙坡区', '南岸区', '北碚区', '綦江区', '大足区', '渝北区', '巴南区', '黔江区', '长寿区', '江津区', '合川区', '永川区', '南川区', '璧山区', '铜梁区', '潼南区', '荣昌区', '开州区', '梁平区', '武隆区'],
    '河北': ['石家庄', '唐山', '秦皇岛', '邯郸', '邢台', '保定', '张家口', '承德', '沧州', '廊坊', '衡水'],
    '山西': ['太原', '大同', '阳泉', '长治', '晋城', '朔州', '晋中', '运城', '忻州', '临汾', '吕梁'],
    '内蒙古': ['呼和浩特', '包头', '乌海', '赤峰', '通辽', '鄂尔多斯', '呼伦贝尔', '巴彦淖尔', '乌兰察布', '兴安盟', '锡林郭勒盟', '阿拉善盟'],
    '辽宁': ['沈阳', '大连', '鞍山', '抚顺', '本溪', '丹东', '锦州', '营口', '阜新', '辽阳', '盘锦', '铁岭', '朝阳', '葫芦岛'],
    '吉林': ['长春', '吉林', '四平', '辽源', '通化', '白山', '松原', '白城', '延边朝鲜族自治州'],
    '黑龙江': ['哈尔滨', '齐齐哈尔', '鸡西', '鹤岗', '双鸭山', '大庆', '伊春', '佳木斯', '七台河', '牡丹江', '黑河', '绥化', '大兴安岭地区'],
    '江苏': ['南京', '无锡', '徐州', '常州', '苏州', '南通', '连云港', '淮安', '盐城', '扬州', '镇江', '泰州', '宿迁'],
    '浙江': ['杭州', '宁波', '温州', '嘉兴', '湖州', '绍兴', '金华', '衢州', '舟山', '台州', '丽水'],
    '安徽': ['合肥', '芜湖', '蚌埠', '淮南', '马鞍山', '淮北', '铜陵', '安庆', '黄山', '滁州', '阜阳', '宿州', '六安', '亳州', '池州', '宣城'],
    '福建': ['福州', '厦门', '莆田', '三明', '泉州', '漳州', '南平', '龙岩', '宁德'],
    '江西': ['南昌', '景德镇', '萍乡', '九江', '新余', '鹰潭', '赣州', '吉安', '宜春', '抚州', '上饶'],
    '山东': ['济南', '青岛', '淄博', '枣庄', '东营', '烟台', '潍坊', '济宁', '泰安', '威海', '日照', '临沂', '德州', '聊城', '滨州', '菏泽'],
    '河南': ['郑州', '开封', '洛阳', '平顶山', '安阳', '鹤壁', '新乡', '焦作', '濮阳', '许昌', '漯河', '三门峡', '南阳', '商丘', '信阳', '周口', '驻马店', '济源'],
    '湖北': ['武汉', '黄石', '十堰', '宜昌', '襄阳', '鄂州', '荆门', '孝感', '荆州', '黄冈', '咸宁', '随州', '恩施土家族苗族自治州', '仙桃', '潜江', '天门', '神农架林区'],
    '湖南': ['长沙', '株洲', '湘潭', '衡阳', '邵阳', '岳阳', '常德', '张家界', '益阳', '郴州', '永州', '怀化', '娄底', '湘西土家族苗族自治州'],
    '广东': ['广州', '韶关', '深圳', '珠海', '汕头', '佛山', '江门', '湛江', '茂名', '肇庆', '惠州', '梅州', '汕尾', '河源', '阳江', '清远', '东莞', '中山', '潮州', '揭阳', '云浮'],
    '广西': ['南宁', '柳州', '桂林', '梧州', '北海', '防城港', '钦州', '贵港', '玉林', '百色', '贺州', '河池', '来宾', '崇左'],
    '海南': ['海口', '三亚', '三沙', '儋州'],
    '四川': ['成都', '自贡', '攀枝花', '泸州', '德阳', '绵阳', '广元', '遂宁', '内江', '乐山', '南充', '眉山', '宜宾', '广安', '达州', '雅安', '巴中', '资阳', '阿坝藏族羌族自治州', '甘孜藏族自治州', '凉山彝族自治州'],
    '贵州': ['贵阳', '六盘水', '遵义', '安顺', '毕节', '铜仁'],
    '云南': ['昆明', '曲靖', '玉溪', '保山', '昭通', '丽江', '普洱', '临沧', '楚雄彝族自治州', '红河哈尼族彝族自治州', '文山壮族苗族自治州', '西双版纳傣族自治州', '大理白族自治州', '德宏傣族景颇族自治州', '怒江傈僳族自治州', '迪庆藏族自治州'],
    '西藏': ['拉萨', '日喀则', '昌都', '林芝', '山南', '那曲', '阿里地区'],
    '陕西': ['西安', '铜川', '宝鸡', '咸阳', '渭南', '延安', '汉中', '榆林', '安康', '商洛'],
    '甘肃': ['兰州', '嘉峪关', '金昌', '白银', '天水', '武威', '张掖', '平凉', '酒泉', '庆阳', '定西', '陇南', '临夏回族自治州', '甘南藏族自治州'],
    '青海': ['西宁', '海东', '海北藏族自治州', '黄南藏族自治州', '海南藏族自治州', '果洛藏族自治州', '玉树藏族自治州', '海西蒙古族藏族自治州'],
    '宁夏': ['银川', '石嘴山', '吴忠', '固原', '中卫'],
    '新疆': ['乌鲁木齐', '克拉玛依', '吐鲁番', '哈密', '昌吉回族自治州', '博尔塔拉蒙古自治州', '巴音郭楞蒙古自治州', '阿克苏地区', '克孜勒苏柯尔克孜自治州', '喀什地区', '和田地区', '伊犁哈萨克自治州', '塔城地区', '阿勒泰地区'],
  };
  
  // 页面加载时自动获取省份和城市（带缓存）
  useEffect(() => {
    const fetchLocation = async () => {
      try {
        // 先检查缓存
        const cachedLocation = localStorage.getItem('userLocation');
        const cacheTime = localStorage.getItem('userLocationTime');
        
        // 如果缓存存在且未过期（24小时），直接使用
        if (cachedLocation && cacheTime) {
          const cacheAge = Date.now() - parseInt(cacheTime);
          if (cacheAge < 24 * 60 * 60 * 1000) { // 24小时内
            const location = JSON.parse(cachedLocation);
            console.log('使用缓存的定位信息:', location);
            
            if (location.province) {
              const province = location.province;
              const cityList = cities[province] || [];
              let selectedCity = '';
              
              if (location.city && cityList.includes(location.city)) {
                selectedCity = location.city;
              } else if (cityList.length > 0) {
                selectedCity = cityList[0];
              }
              
              setFormData(prev => ({
                ...prev,
                province: province,
                city: selectedCity,
              }));
              
              setLocationInfo({
                ip: location.ip,
                message: location.message
              });
            }
            return;
          }
        }
        
        // 缓存过期或不存在，请求新数据
        const response = await fetch('/api/location');
        const result = await response.json();
        
        console.log('定位API返回:', result);
        
        if (result.success && result.data.province) {
          const province = result.data.province;
          const apiCity = result.data.city || '';
          
          // 检查API返回的城市是否在我们的cities列表中
          const cityList = cities[province] || [];
          let selectedCity = '';
          
          if (apiCity && cityList.includes(apiCity)) {
            // API返回的城市在列表中，使用它
            selectedCity = apiCity;
          } else if (cityList.length > 0) {
            // 不在列表中，选择第一个城市
            selectedCity = cityList[0];
          }
          
          setFormData(prev => ({
            ...prev,
            province: province,
            city: selectedCity,
          }));
          
          const locationData = {
            ip: result.data.ip,
            province: province,
            city: apiCity,
            message: result.data.message
          };
          
          setLocationInfo(locationData);
          
          // 缓存结果
          localStorage.setItem('userLocation', JSON.stringify(locationData));
          localStorage.setItem('userLocationTime', Date.now().toString());
          
          console.log('自动定位省份:', province, '城市:', selectedCity, 'IP:', result.data.ip);
          if (apiCity !== selectedCity) {
            console.log('API返回城市:', apiCity, '已调整为:', selectedCity);
          }
          
          // 在控制台显示详细信息
          if (result.data.message) {
            console.log('定位消息:', result.data.message);
          }
        } else if (result.data.message) {
          // 即使没有定位到省份，也保存消息
          setLocationInfo({
            ip: result.data.ip,
            message: result.data.message
          });
          console.log('定位消息:', result.data.message);
        }
      } catch (error) {
        console.error('获取位置失败:', error);
      }
    };

    fetchLocation();
  }, []);
  
  /**
   * 根据学生成绩自动选择合适的档位
   * @param subject 科目
   * @param score 学生成绩（满分150分）
   * @returns 60/90/120 档位
   */
  const selectModeByScore = (subject: string, score: number | null): string => {
    // 如果没有成绩，默认使用60档位
    if (!score) return '60';
    
    // 根据成绩选择档位
    // 0-50分：60档位（基础题为主，适合巩固基础）
    // 50-100分：90档位（中等难度，适合提升）
    // 100-150分：120档位（高难度，适合冲刺高分）
    const scoreRatio = score / 150;
    
    if (scoreRatio < 0.33) {
      return '60';  // 成绩低于50分（33%）
    } else if (scoreRatio < 0.67) {
      return '90';  // 成绩50-100分（33%-67%）
    } else {
      return '120'; // 成绩高于100分（67%以上）
    }
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // 验证必填字段
    if (!formData.name || !formData.grade) {
      alert('请填写姓名和年级');
      return;
    }
    
    setLoading(true);
    
    try {
      const response = await fetch('/api/student/info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          recentScore: formData.recentScore ? parseFloat(formData.recentScore) : null,
        }),
      });
      
      const result = await response.json();
      if (result.success) {
        // 根据学生成绩自动选择合适的档位
        const recentScore = formData.recentScore ? parseFloat(formData.recentScore) : null;
        const selectedMode = selectModeByScore(formData.subject, recentScore);
        
        console.log(`学生成绩: ${recentScore}，自动选择档位: ${selectedMode}`);
        
        // 跳转到答题页面，带上学生ID、科目和自动选择的档位
        router.push(`/quiz?mode=${selectedMode}&studentId=${result.student.id}&subject=${formData.subject}`);
      }
    } catch (error) {
      console.error('保存学生信息失败:', error);
      alert('保存失败，请重试');
    } finally {
      setLoading(false);
    }
  };
  
  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="mx-auto max-w-4xl px-4 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600">
              <BookOpen className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">学生信息</h1>
              <p className="text-sm text-gray-500">请完善基本信息，以便生成个性化学习计划</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-4xl px-4 py-12">
        <div className="overflow-hidden rounded-2xl bg-white shadow-xl">
          <div className="border-b border-gray-100 bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-6">
            <h2 className="text-xl font-semibold text-white">基本信息</h2>
            <p className="mt-1 text-sm text-blue-100">以下信息将帮助我们提供更精准的评测和建议</p>
          </div>
          
          <form onSubmit={handleSubmit} className="p-8">
            <div className="space-y-6">
              {/* 姓名 */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                  <User className="h-4 w-4 text-blue-600" />
                  姓名
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  placeholder="请输入真实姓名"
                  required
                />
              </div>
              
              {/* 年级 */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
                  <GraduationCap className="h-4 w-4 text-blue-600" />
                  年级
                  <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-3">
                  {grades.map((grade) => (
                    <button
                      key={grade}
                      type="button"
                      onClick={() => handleChange('grade', grade)}
                      className={`flex-1 min-w-[100px] px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                        formData.grade === grade
                          ? 'bg-blue-600 text-white border-2 border-blue-600'
                          : 'bg-white text-gray-700 border-2 border-gray-200 hover:border-blue-300 hover:bg-blue-50'
                      }`}
                    >
                      {grade}
                    </button>
                  ))}
                </div>
              </div>
              
              {/* 科目 */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
                  <BookOpen className="h-4 w-4 text-blue-600" />
                  科目
                </label>
                <div className="flex flex-wrap gap-3">
                  {subjects.map((subject) => (
                    <button
                      key={subject}
                      type="button"
                      onClick={() => handleChange('subject', subject)}
                      className={`flex-1 min-w-[100px] px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                        formData.subject === subject
                          ? 'bg-blue-600 text-white border-2 border-blue-600'
                          : 'bg-white text-gray-700 border-2 border-gray-200 hover:border-blue-300 hover:bg-blue-50'
                      }`}
                    >
                      {subject}
                    </button>
                  ))}
                </div>
              </div>
              
              {/* 省市 */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                    <MapPin className="h-4 w-4 text-blue-600" />
                    省份
                  </label>
                  <select
                    value={formData.province}
                    onChange={(e) => {
                      handleChange('province', e.target.value);
                      handleChange('city', ''); // 重置城市
                    }}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="">请选择省份</option>
                    {provinces.map(province => (
                      <option key={province} value={province}>{province}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                    <MapPin className="h-4 w-4 text-blue-600" />
                    城市
                  </label>
                  <select
                    value={formData.city}
                    onChange={(e) => handleChange('city', e.target.value)}
                    disabled={!formData.province}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:bg-gray-50 disabled:cursor-not-allowed"
                  >
                    <option value="">请选择城市</option>
                    {formData.province && cities[formData.province]?.map(city => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                </div>
              </div>
              
              {/* 学校 */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                  <Building2 className="h-4 w-4 text-blue-600" />
                  学校
                </label>
                <input
                  type="text"
                  value={formData.school}
                  onChange={(e) => handleChange('school', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  placeholder="请输入学校全称"
                />
              </div>
              
              {/* 最近成绩 */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                    <Award className="h-4 w-4 text-blue-600" />
                    最近成绩
                  </label>
                  <input
                    type="number"
                    value={formData.recentScore}
                    onChange={(e) => handleChange('recentScore', e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    placeholder="0-150"
                    min="0"
                    max="150"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                    <Award className="h-4 w-4 text-blue-600" />
                    考试类型
                  </label>
                  <select
                    value={formData.scoreType}
                    onChange={(e) => handleChange('scoreType', e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    {scoreTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            
            {/* Submit Button */}
            <div className="mt-8 flex items-center justify-between">
              <button
                type="button"
                onClick={() => router.push('/')}
                className="px-6 py-3 text-sm font-medium text-gray-600 hover:text-gray-800"
              >
                返回首页
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-3 text-sm font-medium text-white hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20 transition-all"
              >
                {loading ? '保存中...' : '开始评测'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
        
        {/* Tip */}
        <div className="mt-6 rounded-lg bg-blue-50 border border-blue-100 px-6 py-4">
          <p className="text-sm text-blue-800">
            💡 <strong>提示：</strong>您的个人信息将仅用于生成个性化学习计划，不会泄露给第三方。
          </p>
        </div>
      </main>
    </div>
  );
}

export default function StudentInfoPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
          <p className="mt-4 text-gray-600">加载中...</p>
        </div>
      </div>
    }>
      <StudentInfoContent />
    </Suspense>
  );
}
