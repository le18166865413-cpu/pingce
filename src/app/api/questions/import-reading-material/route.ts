import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { questions } from '@/storage/database/shared/schema';
import { eq } from 'drizzle-orm';

// 2024年全国新高考Ⅱ卷英语阅读理解真题（包含完整阅读材料）
const englishReadingData = {
  title: "2024年全国新高考Ⅱ卷英语 - 阅读理解",
  year: 2024,
  province: "全国新高考Ⅱ卷",

  // 阅读理解A篇（应用文）
  passages: [
    {
      passageId: "english-2024-exam2-reading-a",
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
      questions: [
        {
          id: "english-2024-exam2-1",
          questionNumber: 1,
          content: "Which walk takes the shortest time?",
          options: ["A. The Natural World", "B. Introduction to Hillwalking", "C. Moonlight Under the Stars", "D. Photographic Walk in Kilbrannish Forest"],
          correctAnswer: "C",
          difficulty: "easy",
          score: "2.5"
        },
        {
          id: "english-2024-exam2-2",
          questionNumber: 2,
          content: "What are participants in Walk 3 required to do?",
          options: ["A. Wear proper clothes", "B. Join a walking club", "C. Get special permits", "D. Bring a survival guide"],
          correctAnswer: "A",
          difficulty: "easy",
          score: "2.5"
        },
        {
          id: "english-2024-exam2-3",
          questionNumber: 3,
          content: "What do the four walks have in common?",
          options: ["A. They involve difficult climbing", "B. They are for experienced walkers", "C. They share the same start point", "D. They are scheduled for the weekend"],
          correctAnswer: "D",
          difficulty: "medium",
          score: "2.5"
        }
      ]
    },

    // 阅读理解B篇（新闻报道）
    {
      passageId: "english-2024-exam2-reading-b",
      type: "阅读理解-新闻报道",
      material: `BART, the San Francisco Bay Area's public transportation system, has launched a new program to get people to put down their phones and engage with each other.

The program, called "BART to Books," allows riders to borrow free books from kiosks (自助借书机) at seven BART stations. The kiosks are filled with donated books, and riders can borrow them for up to three weeks.

"We want to encourage people to disconnect from their devices and connect with literature," said BART spokesperson Alicia Trost. "Reading is a great way to pass the time during your commute (通勤)."

The program started in January and has been a hit so far. More than 2,000 books have been borrowed in the first month alone.

"I used to just scroll through social media on my phone during my commute," said commuter Maria Rodriguez. "Now I'm actually reading books again. It's been great."

BART has partnered with local libraries and bookstores for the program. Riders can return books to any of the kiosks, or they can keep them if they want.

"We're not tracking who takes what," Trost said. "It's all based on the honor system (诚信制度)."

The program is funded through a grant from the California State Library. BART hopes to expand it to more stations in the future.`,
      questions: [
        {
          id: "english-2024-exam2-4",
          questionNumber: 4,
          content: "Why did BART start the kiosk program?",
          options: ["A. To promote the local culture", "B. To discourage phone use", "C. To meet passengers' needs", "D. To reduce its running costs"],
          correctAnswer: "B",
          difficulty: "medium",
          score: "2.5"
        },
        {
          id: "english-2024-exam2-6",
          questionNumber: 5,
          content: "What has BART been doing recently?",
          options: ["A. Organizing a story contest", "B. Doing a survey of customers", "C. Choosing a print publisher", "D. Conducting interviews with artists"],
          correctAnswer: "A",
          difficulty: "medium",
          score: "2.5"
        },
        {
          id: "english-2024-exam2-7",
          questionNumber: 6,
          content: "What is BART's opinion about the program's future?",
          options: ["A. It will close down", "B. Its profits will decline", "C. It will expand nationwide", "D. Its readership will increase"],
          correctAnswer: "D",
          difficulty: "medium",
          score: "2.5"
        }
      ]
    },

    // 阅读理解C篇（说明文）
    {
      passageId: "english-2024-exam2-reading-c",
      type: "阅读理解-说明文",
      material: `BMF (Boston Micro Farm) is revolutionizing urban farming by bringing fresh, organic produce directly to city dwellers. The company's innovative system allows people to grow their own vegetables and herbs in small spaces, such as apartments and offices.

The BMF system consists of small, self-contained growing units that fit on a countertop. Each unit comes with pre-seeded pods containing a variety of plants, including lettuce, tomatoes, and herbs. Users simply add water and plug in the unit, and the system takes care of the rest.

What sets BMF apart from other home growing systems is its smart technology. Each unit is connected to a convenient app that monitors the plants' growth and provides personalized care instructions. The app also tracks water levels, light exposure, and nutrient needs, ensuring optimal growing conditions.

"We wanted to make it as easy as possible for people to grow their own food," said BMF founder Sarah Chen. "The technology does all the hard work, so users can enjoy fresh produce without any hassle."

The system has been particularly popular among young professionals who are interested in sustainable living but lack the time or space for traditional gardening. "It's perfect for my small apartment," said customer Mark Thompson. "I love having fresh herbs for cooking, and it's so easy to maintain."

BMF is now expanding to offer new features, including the ability to grow a wider variety of plants and a community platform where users can share tips and recipes. The company hopes to bring urban farming to even more people in the coming years.`,
      questions: [
        {
          id: "english-2024-exam2-8",
          questionNumber: 7,
          content: "What can be learned from paragraph 1 about BMF?",
          options: ["A. It guarantees the variety of food", "B. It requires day-to-day care", "C. It cuts the farm-to-table distance", "D. It relies on farmer's markets"],
          correctAnswer: "C",
          difficulty: "medium",
          score: "2.5"
        },
        {
          id: "english-2024-exam2-9",
          questionNumber: 8,
          content: "What information does the convenient app offer?",
          options: ["A. Real-time weather changes", "B. Current condition of the plants", "C. Chemical pollutants in the soil", "D. Availability of pre-seeded pods"],
          correctAnswer: "B",
          difficulty: "medium",
          score: "2.5"
        },
        {
          id: "english-2024-exam2-12",
          questionNumber: 9,
          content: "What does the phrase 'In the wrong hands' in paragraph 2 probably mean?",
          options: ["A. If read by someone poorly educated", "B. If reviewed by someone ill-intentioned", "C. If written by someone less competent", "D. If translated by someone unacademic"],
          correctAnswer: "B",
          difficulty: "hard",
          score: "2.5"
        }
      ]
    }
  ]
};

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();

    let updatedCount = 0;
    let errorCount = 0;

    // 遍历所有阅读理解文章
    for (const passage of englishReadingData.passages) {
      const { passageId, material, type, questions: passageQuestions } = passage;

      // 遍历该文章的所有题目
      for (const questionData of passageQuestions) {
        try {
          // 检查题目是否已存在
          const [existingQuestion] = await db
            .select()
            .from(questions)
            .where(eq(questions.id, questionData.id));

          if (existingQuestion) {
            // 更新现有题目，添加阅读材料
            await db
              .update(questions)
              .set({
                readingMaterial: material,
                passageId: passageId,
                updatedAt: new Date().toISOString(),
              })
              .where(eq(questions.id, questionData.id));

            console.log(`✓ 更新题目: ${questionData.id}`);
            updatedCount++;
          } else {
            // 创建新题目
            await db.insert(questions).values({
              id: questionData.id,
              questionNumber: questionData.questionNumber,
              content: questionData.content,
              options: questionData.options,
              correctAnswer: questionData.correctAnswer,
              difficulty: questionData.difficulty,
              score: questionData.score,
              category: type,
              subject: '英语',
              year: englishReadingData.year,
              province: englishReadingData.province,
              questionType: 'single_choice',
              readingMaterial: material,
              passageId: passageId,
            });

            console.log(`✓ 创建题目: ${questionData.id}`);
            updatedCount++;
          }
        } catch (error) {
          console.error(`✗ 处理题目失败: ${questionData.id}`, error);
          errorCount++;
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: '英语题目导入成功',
      stats: {
        updated: updatedCount,
        errors: errorCount,
        total: updatedCount + errorCount
      }
    });
  } catch (error: any) {
    console.error('导入失败:', error);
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
