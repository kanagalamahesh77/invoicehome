import { router, publicProcedure } from "./trpc";
import { TRPCError } from "@trpc/server";
import { db } from "../db";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";

export const appRouter = router({
  authCallback: publicProcedure.query(async () => {
    const { getUser } = getKindeServerSession();
    const user = await getUser();

    if (!user || !user.id || !user.email) {
      throw new TRPCError({ code: "UNAUTHORIZED" });
    }

    const dbUser = await db.user.findUnique({
      where: { id: user.id },
    });

    if (!dbUser) {
      await db.user.create({
        data: {
          id: user.id,
          email: user.email,
          name: user.given_name || "Unknown User",
        },
      });
    }

    return { success: true, userId: user.id, email: user.email };
  }),
});

export type AppRouter = typeof appRouter;
