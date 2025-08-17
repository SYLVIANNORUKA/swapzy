type User = {
    id: string;
    email: string;
    fullName: string;
};
interface JWTPayload {
    userId: string;
    email: string;
    iat?: number;
    exp?: number;
}
export declare const generateToken: (user: User) => string;
export declare const verifyToken: (token: string) => JWTPayload;
export declare const generateRefreshToken: (user: User) => string;
export declare const extractTokenFromHeader: (authHeader: string) => string;
export {};
//# sourceMappingURL=jwt.d.ts.map