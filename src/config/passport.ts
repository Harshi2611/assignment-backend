import passport from "passport";
import { ExtractJwt, Strategy as JwtStrategy } from "passport-jwt";

const secret = process.env.JWT_ACCESS_SECRET;

if (!secret) {
  throw new Error("JWT_ACCESS_SECRET is missing");
}

passport.use(
  "jwt",
  new JwtStrategy(
    {
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: secret,
    },
    async (payload, done) => {
      try {
        const user = {
          id: payload.user_id,
          organization_id: payload.organization_id,
          email: payload.email,
          role_id: payload.role_id,
          role_name: payload.role_name,
        };

        return done(null, user);
      } catch (error) {
        return done(error, false);
      }
    },
  ),
);

export default passport;
