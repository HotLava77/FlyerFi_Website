#!/bin/bash
OUTPUT=~/workspace/FLYERFI_MASTER_COPY.md
echo "# FlyerFi — Master Copy Document" > $OUTPUT
echo "All pages, all portals, organized by page" >> $OUTPUT
echo "Generated: $(date)" >> $OUTPUT
echo "" >> $OUTPUT

# Process each page file individually with its name as header
find client/src/pages client/src/components -name "*.tsx" | sort | while read file; do
  # Get clean page name
  pagename=$(echo $file | sed 's|client/src/||' | sed 's|\.tsx||')
  
  # Extract only clean string literals (not variables, not imports, not classnames)
  strings=$(grep -oE '"[A-Z][^"${}]{8,}"' "$file" | \
    grep -v "import\|require\|className\|tailwind\|font-\|text-\|bg-\|flex\|grid\|border\|rounded\|px-\|py-\|mb-\|mt-\|mr-\|ml-\|w-\|h-\|gap-\|space-\|ring-\|shadow\|overflow\|cursor\|pointer\|none\|auto\|full\|center\|start\|end\|rgba\|#[0-9a-fA-F]" | \
    tr -d '"' | sort -u)
  
  if [ -n "$strings" ]; then
    echo "## $pagename" >> $OUTPUT
    echo "$strings" >> $OUTPUT
    echo "" >> $OUTPUT
  fi
done

echo "✅ Done: $OUTPUT"
wc -l $OUTPUT
