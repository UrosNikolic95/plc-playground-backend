import { Column, Entity, PrimaryColumn } from 'typeorm';

/** A mission (with a budget) or a finished example. */
@Entity('missions')
export class Mission {
  @PrimaryColumn({ length: 20 })
  id!: string;

  @Column()
  name!: string;

  /** Budget in euros; 0 means no budget. */
  @Column({ type: 'int' })
  budget!: number;

  @Column({ type: 'text' })
  brief!: string;

  @Column({ name: 'is_example', default: false })
  isExample!: boolean;

  @Column({ name: 'sort_order', type: 'int' })
  sortOrder!: number;
}
