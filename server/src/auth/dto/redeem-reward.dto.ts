import { IsInt, IsNotEmpty, IsString, Min } from "class-validator";

export class RedeemRewardDto {
    @IsString()
    @IsNotEmpty()
    rewardId!: string;

    @IsString()
    @IsNotEmpty()
    rewardName!: string;

    @IsInt()
    @Min(1)
    cost!: number;
}
