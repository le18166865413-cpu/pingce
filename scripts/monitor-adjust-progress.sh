#!/bin/bash
# 监控批量分值调整进度

echo "==================== 批量分值调整进度监控 ===================="
echo ""

SUBJECTS=("化学" "物理" "英语" "数学")
TOTALS=(500 554 400 429)

for i in {0..3}; do
  SUBJECT=${SUBJECTS[$i]}
  TOTAL=${TOTALS[$i]}
  LOG_FILE="/tmp/${SUBJECT}-adjust.log"

  echo "【${SUBJECT}】目标: ${TOTAL}题"

  if [ -f "$LOG_FILE" ]; then
    # 提取进度信息
    PROGRESS=$(grep "📈 进度:" "$LOG_FILE" | tail -1 | grep -oP '\d+(?=/)' || echo "0")
    PERCENT=$(grep "📈 进度:" "$LOG_FILE" | tail -1 | grep -oP '\d+(?=%)' || echo "0")

    if [ "$PROGRESS" != "0" ]; then
      echo "  进度: ${PROGRESS}/${TOTAL} (${PERCENT}%)"

      # 提取成功率
      SUCCESS=$(grep "✅ 成功:" "$LOG_FILE" | tail -1 | grep -oP '\d+(?=/)' || echo "0")
      echo "  成功: ${SUCCESS}题"

      # 提取变更数
      CHANGED=$(grep "🔄 变更:" "$LOG_FILE" | tail -1 | grep -oP '\d+(?=/)' || echo "0")
      echo "  变更: ${CHANGED}题"
    else
      echo "  状态: 等待开始..."
    fi
  else
    echo "  状态: 日志文件不存在"
  fi

  echo ""
done

echo "==================== 进程状态 ===================="
ps aux | grep "batch-adjust-scores" | grep -v grep | awk '{print "PID: "$2", CPU: "$3"%, MEM: "$4"%"}'

echo ""
echo "提示：使用 'tail -f /tmp/[科目]-adjust.log' 查看详细日志"
