import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import { ApolloServerPluginDrainHttpServer } from '@apollo/server/plugin/drainHttpServer';
import express from 'express';
import http from 'http';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// 1. GraphQL Type Definitions (Schema)
const typeDefs = `#graphql
  type Todo {
    id: ID!
    title: String!
    completed: Boolean!
    createdAt: String!
  }

  type Query {
    todos: [Todo!]!
  }

  type Mutation {
    createTodo(title: String!): Todo!
    toggleTodo(id: ID!, completed: Boolean!): Todo!
    deleteTodo(id: ID!): Todo!
  }
`;

// 2. GraphQL Resolvers
const resolvers = {
  Query: {
    todos: async () => {
      try {
        return await prisma.todo.findMany({
          orderBy: {
            createdAt: 'desc',
          },
        });
      } catch (error) {
        console.error('Error fetching todos:', error);
        throw new Error('Failed to fetch todos');
      }
    },
  },
  Mutation: {
    createTodo: async (_, { title }) => {
      try {
        return await prisma.todo.create({
          data: {
            title,
            completed: false,
          },
        });
      } catch (error) {
        console.error('Error creating todo:', error);
        throw new Error('Failed to create todo');
      }
    },
    toggleTodo: async (_, { id, completed }) => {
      try {
        return await prisma.todo.update({
          where: { id },
          data: { completed },
        });
      } catch (error) {
        console.error('Error toggling todo:', error);
        throw new Error('Failed to update todo');
      }
    },
    deleteTodo: async (_, { id }) => {
      try {
        return await prisma.todo.delete({
          where: { id },
        });
      } catch (error) {
        console.error('Error deleting todo:', error);
        throw new Error('Failed to delete todo');
      }
    },
  },
};

// 3. Setup Express server with Apollo Server
const app = express();
const httpServer = http.createServer(app);

const server = new ApolloServer({
  typeDefs,
  resolvers,
  plugins: [ApolloServerPluginDrainHttpServer({ httpServer })],
});

await server.start();

app.use(
  '/graphql',
  cors({
    origin: ['http://localhost:5173', 'https://studio.apollographql.com'],
    credentials: true,
  }),
  express.json(),
  expressMiddleware(server, {
    context: async () => ({ prisma }),
  }),
);

const PORT = process.env.PORT || 4000;

await new Promise((resolve) => httpServer.listen({ port: PORT }, resolve));
console.log(`🚀 Server ready at http://localhost:${PORT}/graphql`);
