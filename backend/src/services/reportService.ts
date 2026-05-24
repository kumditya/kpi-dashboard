import { createObjectCsvWriter } from 'csv-writer';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { pool } from '../config/database';
import logger from '../utils/logger';
import { kpiService } from './kpiService';
import { orderService } from './orderService';
import fs from 'fs';
import path from 'path';

export class ReportService {
  private reportsDir = path.join(process.cwd(), 'reports');

  constructor() {
    // Ensure reports directory exists
    if (!fs.existsSync(this.reportsDir)) {
      fs.mkdirSync(this.reportsDir, { recursive: true });
    }
  }

  /**
   * Generate CSV report for orders
   */
  async generateOrdersCSV(filters: {
    from: string;
    to: string;
    department_id?: string;
    status?: string;
  }): Promise<string> {
    const { orders } = await orderService.getOrders({
      ...filters,
      limit: 100000, // Max export limit
    });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `orders-report-${timestamp}.csv`;
    const filepath = path.join(this.reportsDir, filename);

    const csvWriter = createObjectCsvWriter({
      path: filepath,
      header: [
        { id: 'order_id', title: 'Order ID' },
        { id: 'order_date', title: 'Order Date' },
        { id: 'department_name', title: 'Department' },
        { id: 'status', title: 'Status' },
        { id: 'fallout_reason', title: 'Fallout Reason' },
        { id: 'fallout_code', title: 'Fallout Code' },
        { id: 'processing_time_ms', title: 'Processing Time (ms)' },
        { id: 'customer_id', title: 'Customer ID' },
        { id: 'order_value', title: 'Order Value' },
      ],
    });

    await csvWriter.writeRecords(orders);

    logger.info('CSV report generated', { filename, record_count: orders.length });

    return filepath;
  }

  /**
   * Generate CSV report for KPI summary
   */
  async generateKPISummaryCSV(from: string, to: string): Promise<string> {
    const trends = await kpiService.getTrends(from, to);

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `kpi-summary-${timestamp}.csv`;
    const filepath = path.join(this.reportsDir, filename);

    const csvWriter = createObjectCsvWriter({
      path: filepath,
      header: [
        { id: 'date', title: 'Date' },
        { id: 'total_orders', title: 'Total Orders' },
        { id: 'successful_orders', title: 'Successful Orders' },
        { id: 'fallout_orders', title: 'Fallout Orders' },
        { id: 'success_rate', title: 'Success Rate (%)' },
      ],
    });

    await csvWriter.writeRecords(trends);

    logger.info('KPI Summary CSV generated', { filename, record_count: trends.length });

    return filepath;
  }

  /**
   * Generate Excel report for orders
   */
  async generateOrdersExcel(filters: {
    from: string;
    to: string;
    department_id?: string;
    status?: string;
  }): Promise<string> {
    const { orders } = await orderService.getOrders({
      ...filters,
      limit: 100000,
    });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `orders-report-${timestamp}.xlsx`;
    const filepath = path.join(this.reportsDir, filename);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Orders');

    // Add headers
    worksheet.columns = [
      { header: 'Order ID', key: 'order_id', width: 20 },
      { header: 'Order Date', key: 'order_date', width: 15 },
      { header: 'Department', key: 'department_name', width: 20 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Fallout Reason', key: 'fallout_reason', width: 30 },
      { header: 'Fallout Code', key: 'fallout_code', width: 15 },
      { header: 'Processing Time (ms)', key: 'processing_time_ms', width: 18 },
      { header: 'Customer ID', key: 'customer_id', width: 20 },
      { header: 'Order Value', key: 'order_value', width: 15 },
    ];

    // Style header row
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' },
    };
    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    // Add data
    orders.forEach((order: any) => {
      worksheet.addRow({
        order_id: order.order_id,
        order_date: order.order_date,
        department_name: order.department_name,
        status: order.status,
        fallout_reason: order.fallout_reason || '',
        fallout_code: order.fallout_code || '',
        processing_time_ms: order.processing_time_ms,
        customer_id: order.customer_id || '',
        order_value: order.order_value || 0,
      });
    });

    // Add conditional formatting for status
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber > 1) {
        const statusCell = row.getCell(4);
        if (statusCell.value === 'SUCCESS') {
          statusCell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFC6EFCE' },
          };
        } else if (statusCell.value === 'FALLOUT') {
          statusCell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFFFC7CE' },
          };
        }
      }
    });

    await workbook.xlsx.writeFile(filepath);

    logger.info('Excel report generated', { filename, record_count: orders.length });

    return filepath;
  }

  /**
   * Generate comprehensive Excel report with multiple sheets
   */
  async generateComprehensiveExcel(from: string, to: string): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `comprehensive-report-${timestamp}.xlsx`;
    const filepath = path.join(this.reportsDir, filename);

    const workbook = new ExcelJS.Workbook();

    // Sheet 1: KPI Summary
    const summarySheet = workbook.addWorksheet('KPI Summary');
    const trends = await kpiService.getTrends(from, to);

    summarySheet.columns = [
      { header: 'Date', key: 'date', width: 15 },
      { header: 'Total Orders', key: 'total_orders', width: 15 },
      { header: 'Successful', key: 'successful_orders', width: 15 },
      { header: 'Fallouts', key: 'fallout_orders', width: 15 },
      { header: 'Success Rate (%)', key: 'success_rate', width: 18 },
    ];

    summarySheet.getRow(1).font = { bold: true };
    summarySheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' },
    };
    summarySheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    trends.forEach((trend: any) => {
      summarySheet.addRow(trend);
    });

    // Sheet 2: Department Fallouts
    const deptSheet = workbook.addWorksheet('Department Fallouts');
    const deptFallouts = await kpiService.getDepartmentFallouts(from, to);

    deptSheet.columns = [
      { header: 'Department', key: 'department_name', width: 25 },
      { header: 'Fallout Count', key: 'fallout_count', width: 15 },
      { header: 'Total Orders', key: 'total_orders', width: 15 },
      { header: 'Fallout Rate (%)', key: 'fallout_rate', width: 18 },
      { header: '% of Total', key: 'percentage_of_total', width: 15 },
    ];

    deptSheet.getRow(1).font = { bold: true };
    deptSheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' },
    };
    deptSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    deptFallouts.forEach((dept: any) => {
      deptSheet.addRow(dept);
    });

    // Sheet 3: Fallout Reasons
    const reasonsSheet = workbook.addWorksheet('Fallout Reasons');
    const reasons = await kpiService.getFalloutReasons(from, to, undefined, 20);

    reasonsSheet.columns = [
      { header: 'Fallout Code', key: 'fallout_code', width: 20 },
      { header: 'Fallout Reason', key: 'fallout_reason', width: 40 },
      { header: 'Occurrences', key: 'occurrence_count', width: 15 },
      { header: 'Percentage (%)', key: 'percentage', width: 18 },
    ];

    reasonsSheet.getRow(1).font = { bold: true };
    reasonsSheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' },
    };
    reasonsSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    reasons.forEach((reason: any) => {
      reasonsSheet.addRow(reason);
    });

    await workbook.xlsx.writeFile(filepath);

    logger.info('Comprehensive Excel report generated', { filename });

    return filepath;
  }

  /**
   * Generate PDF report
   */
  async generatePDFReport(from: string, to: string): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `kpi-report-${timestamp}.pdf`;
    const filepath = path.join(this.reportsDir, filename);

    const doc = new PDFDocument({ margin: 50 });
    const stream = fs.createWriteStream(filepath);
    doc.pipe(stream);

    // Title
    doc.fontSize(20).text('KPI Dashboard Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Period: ${from} to ${to}`, { align: 'center' });
    doc.moveDown(2);

    // Get data
    const summary = await kpiService.getDailySummary(from, to);
    const trends = await kpiService.getTrends(from, to);
    const deptFallouts = await kpiService.getDepartmentFallouts(from, to);

    // Summary Section
    doc.fontSize(16).text('Summary', { underline: true });
    doc.moveDown();
    doc.fontSize(12);
    doc.text(`Total Orders: ${summary.total_orders}`);
    doc.text(`Successful Orders: ${summary.successful_orders}`);
    doc.text(`Fallout Orders: ${summary.fallout_orders}`);
    doc.text(`Success Rate: ${summary.success_rate}%`);
    doc.moveDown(2);

    // Department Fallouts Section
    doc.fontSize(16).text('Department Fallouts', { underline: true });
    doc.moveDown();
    doc.fontSize(10);

    deptFallouts.slice(0, 10).forEach((dept: any) => {
      doc.text(
        `${dept.department_name}: ${dept.fallout_count} fallouts (${dept.fallout_rate}% rate)`
      );
    });

    doc.moveDown(2);

    // Trends Section
    doc.fontSize(16).text('Daily Trends', { underline: true });
    doc.moveDown();
    doc.fontSize(10);

    trends.slice(0, 7).forEach((trend: any) => {
      doc.text(
        `${trend.date}: ${trend.total_orders} orders, ${trend.success_rate}% success rate`
      );
    });

    // Footer
    doc.moveDown(3);
    doc.fontSize(8).text(`Generated on: ${new Date().toLocaleString()}`, {
      align: 'center',
    });

    doc.end();

    return new Promise((resolve, reject) => {
      stream.on('finish', () => {
        logger.info('PDF report generated', { filename });
        resolve(filepath);
      });
      stream.on('error', reject);
    });
  }

  /**
   * Clean up old report files (older than 7 days)
   */
  async cleanupOldReports(): Promise<number> {
    const files = fs.readdirSync(this.reportsDir);
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    let deletedCount = 0;

    files.forEach((file) => {
      const filepath = path.join(this.reportsDir, file);
      const stats = fs.statSync(filepath);

      if (stats.mtimeMs < sevenDaysAgo) {
        fs.unlinkSync(filepath);
        deletedCount++;
      }
    });

    logger.info('Old reports cleaned up', { deleted_count: deletedCount });

    return deletedCount;
  }

  /**
   * Get report file
   */
  getReportFile(filename: string): string {
    const filepath = path.join(this.reportsDir, filename);
    
    if (!fs.existsSync(filepath)) {
      throw new Error('Report file not found');
    }

    return filepath;
  }
}

export const reportService = new ReportService();

// Made with Bob