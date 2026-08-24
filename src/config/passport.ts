import { Request } from "express";
import passport from "passport";
import { Strategy as JwtStrategy, StrategyOptions } from "passport-jwt";
import { User } from "../models";

const tokenExtractor = (req: Request) => {
  return req.headers.authorization?.split(" ")[1] ?? null;
};

const opts: StrategyOptions = {
  jwtFromRequest: tokenExtractor,
  secretOrKey: process.env.JWT_ACCESS_SECRET as string,
};

passport.use(
  new JwtStrategy(opts, async (payload, done) => {
    try {
      const user = await User.findOne({
        where: {
          id: payload.user_id,
          organization_id: payload.organization_id,
        },
      });
      if (!user) return done(null, false);
      return done(null, user);
    } catch (err) {
      return done(err, false);
    }
  }),
);

export default passport;
