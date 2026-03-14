#!/bin/bash
set -e

echo "Building Account Team Dashboard..."
npm run build

echo ""
echo "Build complete! Output in ./dist/"
echo ""
echo "To serve locally:"
echo "  npx serve dist"
echo ""
echo "To deploy to Databricks Apps:"
echo "  databricks apps deploy --source-code-path ./dist"
