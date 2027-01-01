import {
  DataTypes,
  Model,
  type CreationOptional,
  type ForeignKey,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize';
import type { User } from './user.model.js';

export class EmailVerificationOtp extends Model<
  InferAttributes<EmailVerificationOtp>,
  InferCreationAttributes<EmailVerificationOtp>
> {
  declare id: CreationOptional<string>;
  declare userId: ForeignKey<User['id']>;
  declare otpHash: string;
  declare attempts: CreationOptional<number>;
  declare expiresAt: Date;
  declare usedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
}

export function initEmailVerificationOtpModel(
  sequelize: Sequelize
): typeof EmailVerificationOtp {
  EmailVerificationOtp.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'user_id',
        references: {
          model: 'users',
          key: 'id',
        },
        onDelete: 'CASCADE',
      },
      otpHash: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: 'otp_hash',
      },
      attempts: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      expiresAt: {
        type: DataTypes.DATE,
        allowNull: false,
        field: 'expires_at',
      },
      usedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        defaultValue: null,
        field: 'used_at',
      },
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        field: 'created_at',
      },
    },
    {
      sequelize,
      tableName: 'email_verification_otps',
      underscored: true,
      timestamps: true,
      updatedAt: false,
    }
  );

  return EmailVerificationOtp;
}

