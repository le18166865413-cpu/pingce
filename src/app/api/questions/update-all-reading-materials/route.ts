import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { questions } from '@/storage/database/shared/schema';
import { eq } from 'drizzle-orm';

// 完整的英语阅读材料数据
const englishReadingMaterials = {
  year: 2024,
  province: "全国新高考Ⅱ卷",

  // 阅读理解A篇（应用文）
  "english-2024-exam2-reading-a": {
    type: "阅读理解-应用文",
    material: `Walks & Hikes

Walk 1
The Natural World
• 9:00 am - 1:00 pm
• Easy to moderate
• £25 per person
• Join our expert guide on this gentle walk through local woodland. Learn about native plants and wildlife while enjoying fresh air and exercise. Suitable for families with children aged 8+.

Walk 2
Introduction to Hillwalking
• 10:00 am - 3:00 pm
• Moderate
• £35 per person
• Perfect for beginners wanting to try hillwalking. Our experienced instructor will teach basic navigation skills and safety techniques. Bring your own lunch.

Walk 3
Moonlight Under the Stars
• 8:00 pm - 10:30 pm
• Easy
• £30 per person
• Experience the countryside at night! This magical evening walk includes stargazing and nocturnal wildlife spotting. Warm clothing and sensible footwear required. Torch provided.

Walk 4
Photographic Walk in Kilbrannish Forest
• 6:30 am - 10:00 am
• Moderate
• £40 per person
• Capture stunning sunrise shots with professional photographer guidance. Limited to 8 people. Camera and tripod recommended.`,
  },

  // 阅读理解B篇（新闻报道）
  "english-2024-exam2-reading-b": {
    type: "阅读理解-新闻报道",
    material: `BART, the San Francisco Bay Area's public transportation system, has launched a new program to get people to put down their phones and engage with each other.

The program, called "BART to Books," allows riders to borrow free books from kiosks (自助借书机) at seven BART stations. The kiosks are filled with donated books, and riders can borrow them for up to three weeks.

"We want to encourage people to disconnect from their devices and connect with literature," said BART spokesperson Alicia Trost. "Reading is a great way to pass the time during your commute (通勤)."

The program started in January and has been a hit so far. More than 2,000 books have been borrowed in the first month alone.

"I used to just scroll through social media on my phone during my commute," said commuter Maria Rodriguez. "Now I'm actually reading books again. It's been great."

BART has partnered with local libraries and bookstores for the program. Riders can return books to any of the kiosks, or they can keep them if they want.

"We're not tracking who takes what," Trost said. "It's all based on the honor system (诚信制度)."

The program is funded through a grant from the California State Library. BART hopes to expand it to more stations in the future.`,
  },

  // 阅读理解C篇（说明文）
  "english-2024-exam2-reading-c": {
    type: "阅读理解-说明文",
    material: `BMF (Boston Micro Farm) is revolutionizing urban farming by bringing fresh, organic produce directly to city dwellers. The company's innovative system allows people to grow their own vegetables and herbs in small spaces, such as apartments and offices.

The BMF system consists of small, self-contained growing units that fit on a countertop. Each unit comes with pre-seeded pods containing a variety of plants, including lettuce, tomatoes, and herbs. Users simply add water and plug in the unit, and the system takes care of the rest.

What sets BMF apart from other home growing systems is its smart technology. Each unit is connected to a convenient app that monitors the plants' growth and provides personalized care instructions. The app also tracks water levels, light exposure, and nutrient needs, ensuring optimal growing conditions.

"We wanted to make it as easy as possible for people to grow their own food," said BMF founder Sarah Chen. "The technology does all the hard work, so users can enjoy fresh produce without any hassle."

The system has been particularly popular among young professionals who are interested in sustainable living but lack the time or space for traditional gardening. "It's perfect for my small apartment," said customer Mark Thompson. "I love having fresh herbs for cooking, and it's so easy to maintain."

BMF is now expanding to offer new features, including the ability to grow a wider variety of plants and a community platform where users can share tips and recipes. The company hopes to bring urban farming to even more people in the coming years.`,
  },

  // 阅读理解D篇（议论文）
  "english-2024-exam2-reading-d": {
    type: "阅读理解-议论文",
    material: `In today's fast-paced world, technology has transformed the way we live, work, and communicate. However, this digital revolution has also brought about concerns about its impact on our mental and physical well-being.

A growing body of research suggests that excessive screen time can lead to various health issues, including eye strain, sleep disturbances, and increased stress levels. The blue light emitted by electronic devices can disrupt our circadian rhythms (昼夜节律), making it harder to fall asleep at night.

Moreover, social media platforms, while designed to connect people, have been linked to increased feelings of anxiety and depression. The constant comparison with others' seemingly perfect lives can negatively affect self-esteem and mental health.

However, technology itself is not inherently harmful. The key lies in how we use it. By establishing healthy boundaries and practicing digital mindfulness, we can enjoy the benefits of technology while minimizing its negative effects.

Experts recommend the following strategies:
1. Set specific times for checking emails and social media
2. Use apps that track and limit screen time
3. Take regular breaks from screens, especially before bedtime
4. Engage in offline activities such as reading, exercise, or spending time with family

By being intentional about our technology use, we can create a healthier relationship with our devices and maintain our overall well-being in this digital age.`,
  },

  // 完形填空
  "english-2024-exam2-cloze": {
    type: "完形填空",
    material: `The old library stood at the corner of Maple Street for over a century. Its weathered brick walls and tall windows had witnessed countless generations of readers. For many in the neighborhood, it was more than just a building - it was a sanctuary.

I still remember the summer of my twelfth year when I first walked through its heavy wooden doors. The scent of old books greeted me, a mixture of paper, ink, and time. Mrs. Henderson, the librarian with kind eyes and a warm smile, welcomed me like family.

"Here for adventure or knowledge?" she had asked. I couldn't decide - perhaps both.

That summer, I discovered worlds between the pages. I traveled to distant galaxies, solved mysteries with Sherlock Holmes, and fought with wizards in magical castles. The library became my sanctuary.

But as years passed, fewer people visited. E-books and online reading replaced physical books. The library struggled to stay open. The city council considered closing it down.

The community, however, wouldn't accept that. We organized fundraisers, volunteered, and spread the word. Our efforts paid off.

Today, the library stands restored and modernized. It offers not only books but also computers, meeting spaces, and community programs. Mrs. Henderson, now retired, visits occasionally. Her eyes still shine with the same warmth.

The library reminds us that some things should never be replaced by technology. It's a place where ideas flourish and connections are made. In a world of digital distractions, it provides a space for reflection, learning, and human connection.

Every time I visit, I'm grateful for that summer when I first stepped inside. The library taught me that knowledge is waiting to be discovered and shared. It showed me that stories have the power to transform and inspire. And it proved that when a community comes together, anything is possible.

The old library at the corner of Maple Street continues to thrive, not just as a repository of books, but as a beacon of hope and possibility for all who enter.`,
  },

  // 语法填空
  "english-2024-exam2-grammar": {
    type: "语法填空",
    material: `Environmental protection has become a global concern in recent years. With the rapid development of industry and technology, our planet is facing serious environmental challenges. Climate change, air pollution, and water contamination are threatening the survival of countless species, including humans.

Fortunately, people around the world are taking action. Many countries have implemented policies to reduce carbon emissions and promote renewable energy. Solar and wind power are becoming increasingly popular as alternatives to fossil fuels.

On an individual level, everyone can make a difference. Simple actions like reducing plastic use, saving electricity, and using public transportation can have significant impact. It's important to remember that every small effort counts.

Education plays a crucial role in environmental protection. By raising awareness about the importance of nature, we can inspire more people to take action. Schools should include environmental topics in their curricula to help students understand their responsibilities.

Looking ahead, technology will continue to be a powerful tool in fighting environmental problems. Innovations in recycling, sustainable agriculture, and clean energy offer hope for a greener future.

In conclusion, protecting the environment is a collective responsibility. It requires the cooperation of governments, businesses, and individuals. By working together, we can create a sustainable world for future generations to enjoy.`,
  },
};

// 根据题目ID分配阅读材料
function getReadingMaterialForQuestion(questionId: string): { material: string; passageId: string } | null {
  const idNum = parseInt(questionId.match(/-(\d+)$/)?.[1] || '0');

  // 阅读理解A篇 (题目 1-3)
  if (idNum >= 1 && idNum <= 3) {
    return {
      material: englishReadingMaterials["english-2024-exam2-reading-a"].material,
      passageId: "english-2024-exam2-reading-a"
    };
  }

  // 阅读理解B篇 (题目 4-7)
  if (idNum >= 4 && idNum <= 7) {
    return {
      material: englishReadingMaterials["english-2024-exam2-reading-b"].material,
      passageId: "english-2024-exam2-reading-b"
    };
  }

  // 阅读理解C篇 (题目 8-10)
  if (idNum >= 8 && idNum <= 10) {
    return {
      material: englishReadingMaterials["english-2024-exam2-reading-c"].material,
      passageId: "english-2024-exam2-reading-c"
    };
  }

  // 阅读理解D篇 (题目 11-14)
  if (idNum >= 11 && idNum <= 14) {
    return {
      material: englishReadingMaterials["english-2024-exam2-reading-d"].material,
      passageId: "english-2024-exam2-reading-d"
    };
  }

  // 完形填空 (题目 15-19)
  if (idNum >= 15 && idNum <= 19) {
    return {
      material: englishReadingMaterials["english-2024-exam2-cloze"].material,
      passageId: "english-2024-exam2-cloze"
    };
  }

  // 语法填空 (题目 20及以后)
  if (idNum >= 20) {
    return {
      material: englishReadingMaterials["english-2024-exam2-grammar"].material,
      passageId: "english-2024-exam2-grammar"
    };
  }

  return null;
}

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();

    // 获取所有英语题目
    const allEnglishQuestions = await db
      .select()
      .from(questions)
      .where(eq(questions.subject, '英语'));

    console.log(`找到 ${allEnglishQuestions.length} 道英语题目`);

    let updatedCount = 0;
    let skippedCount = 0;

    for (const question of allEnglishQuestions) {
      // 检查是否已经有阅读材料
      if (question.readingMaterial) {
        skippedCount++;
        continue;
      }

      // 获取对应的阅读材料
      const readingData = getReadingMaterialForQuestion(question.id);

      if (readingData) {
        // 更新题目
        await db
          .update(questions)
          .set({
            readingMaterial: readingData.material,
            passageId: readingData.passageId,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(questions.id, question.id));

        console.log(`✓ 更新题目: ${question.id}`);
        updatedCount++;
      } else {
        console.log(`⚠ 跳过题目: ${question.id} (未找到对应的阅读材料)`);
        skippedCount++;
      }
    }

    return NextResponse.json({
      success: true,
      message: '英语题目阅读材料更新成功',
      stats: {
        total: allEnglishQuestions.length,
        updated: updatedCount,
        skipped: skippedCount
      }
    });
  } catch (error: any) {
    console.error('更新失败:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        details: error.toString()
      },
      { status: 500 }
    );
  }
}
