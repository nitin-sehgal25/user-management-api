
# AWS Lambda Node.js 22 base image
FROM public.ecr.aws/lambda/nodejs:22

# Set working directory
WORKDIR ${LAMBDA_TASK_ROOT}

# Copy package files
COPY package*.json ./

# Install production dependencies
RUN npm ci --omit=dev

# Copy application source
COPY src/ ./src/

# Lambda handler
CMD ["src/index.handler"]
