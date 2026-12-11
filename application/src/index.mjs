
import { randomUUID } from "node:crypto";

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";

import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  ScanCommand,
  UpdateCommand,
  DeleteCommand
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});

const dynamodb = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.TABLE_NAME;

const response = (statusCode, data) => ({
  statusCode,
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify(data)
});

// CREATE USER
async function createUser(body) {
  const { name, email, age } = body;

  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !Number.isInteger(age) ||
    age < 0
  ) {
    return response(400, {
      success: false,
      message: "Valid name, email and age are required"
    });
  }

  const user = {
    id: randomUUID(),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    age,
    createdAt: new Date().toISOString()
  };

  await dynamodb.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: user
    })
  );

  return response(201, {
    success: true,
    message: "Perfect!User created successfully!",
    data: user
  });
}

// GET ALL USERS
async function getUsers() {
  const result = await dynamodb.send(
    new ScanCommand({
      TableName: TABLE_NAME,
      Limit: 100
    })
  );

  return response(200, {
    success: true,
    count: result.Items?.length ?? 0,
    data: result.Items ?? []
  });
}

// GET USER BY ID
async function getUserById(id) {
  const result = await dynamodb.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { id }
    })
  );

  if (!result.Item) {
    return response(404, {
      success: false,
      message: "Oops! User not found!....."
    });
  }

  return response(200, {
    success: true,
    data: result.Item
  });
}

// UPDATE USER
async function updateUser(id, body) {
  const allowedFields = ["name", "email", "age"];

  const fields = Object.keys(body);

  if (
    fields.length === 0 ||
    fields.some(field => !allowedFields.includes(field))
  ) {
    return response(400, {
      success: false,
      message: "Provide valid fields: name, email or age"
    });
  }

  if (
    ("name" in body &&
      (typeof body.name !== "string" || !body.name.trim())) ||
    ("email" in body &&
      (typeof body.email !== "string" ||
       !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email))) ||
    ("age" in body &&
      (!Number.isInteger(body.age) || body.age < 0))
  ) {
    return response(400, {
      success: false,
      message: "Invalid user field values"
    });
  }

  const names = {};
  const values = {};
  const expressions = [];

  for (const field of fields) {
    names[`#${field}`] = field;

    let value = body[field];

    if (field === "name") value = value.trim();
    if (field === "email") value = value.trim().toLowerCase();

    values[`:${field}`] = value;
    expressions.push(`#${field} = :${field}`);
  }

  names["#updatedAt"] = "updatedAt";
  values[":updatedAt"] = new Date().toISOString();

  expressions.push("#updatedAt = :updatedAt");

  const result = await dynamodb.send(
    new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { id },
      UpdateExpression: "SET " + expressions.join(", "),
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
      ConditionExpression: "attribute_exists(id)",
      ReturnValues: "ALL_NEW"
    })
  );

  return response(200, {
    success: true,
    message: "User updated successfully",
    data: result.Attributes
  });
}

// DELETE USER
async function deleteUser(id) {
  const result = await dynamodb.send(
    new DeleteCommand({
      TableName: TABLE_NAME,
      Key: { id },
      ConditionExpression: "attribute_exists(id)",
      ReturnValues: "ALL_OLD"
    })
  );

  return response(200, {
    success: true,
    message: "User deleted successfully",
    data: result.Attributes
  });
}

// MAIN LAMBDA HANDLER
export const handler = async (event) => {
  try {
    console.log("Incoming request:", JSON.stringify(event));

    const method = event.requestContext?.http?.method;
    const path = event.rawPath;

    const id = event.pathParameters?.id;

    const body = event.body
      ? JSON.parse(event.body)
      : {};

    if (method === "POST" && path === "/users") {
      return await createUser(body);
    }

    if (method === "GET" && path === "/users") {
      return await getUsers();
    }

    if (method === "GET" && id) {
      return await getUserById(id);
    }

    if (method === "PUT" && id) {
      return await updateUser(id, body);
    }

    if (method === "DELETE" && id) {
      return await deleteUser(id);
    }

    return response(404, {
      success: false,
      message: "Route not found"
    });

  } catch (error) {
    console.error("Lambda error:", error);

    if (error.name === "ConditionalCheckFailedException") {
      return response(404, {
        success: false,
        message: "User not found"
      });
    }

    if (error instanceof SyntaxError) {
      return response(400, {
        success: false,
        message: "Invalid JSON request body"
      });
    }

    return response(500, {
      success: false,
      message: "Internal server error"
    });
  }
};
