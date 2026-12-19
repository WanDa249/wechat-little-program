import { IsNotEmpty, IsString } from "class-validator";

export class AccountLoginDto {
    @IsString()
    @IsNotEmpty()
    account!: string;

    @IsString()
    @IsNotEmpty()
    password!: string;
}
