import { IsNotEmpty, IsString, MinLength } from "class-validator";

export class AccountRegisterDto {
    @IsString()
    @IsNotEmpty()
    account!: string;

    @IsString()
    @IsNotEmpty()
    nickName!: string;

    @IsString()
    @MinLength(6)
    password!: string;
}
