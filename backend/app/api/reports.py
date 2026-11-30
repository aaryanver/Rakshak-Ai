from typing import List
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Report, Analysis
from app.schemas import ReportGenerateRequest, ReportResponse
from app.services.report_service import ReportService

router = APIRouter(prefix="/api/reports", tags=["Reports"])

@router.post("/generate", response_model=ReportResponse)
def generate_report(body: ReportGenerateRequest, db: Session = Depends(get_db)):
    if not body.analysis_id:
        # If no analysis_id provided, pick the latest analysis
        latest = db.query(Analysis).order_by(Analysis.created_at.desc()).first()
        if not latest:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No analysis records found. Please analyze security logs first before generating a report."
            )
        target_analysis_id = latest.id
    else:
        target_analysis_id = body.analysis_id

    try:
        report = ReportService.generate_report_for_analysis(db, target_analysis_id, body.title)
        return report
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to generate report: {str(e)}")

@router.get("", response_model=List[ReportResponse])
def list_reports(db: Session = Depends(get_db)):
    return db.query(Report).order_by(Report.created_at.desc()).all()

@router.get("/{report_id}", response_model=ReportResponse)
def get_report(report_id: str, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    return report

@router.get("/{report_id}/download")
def download_report_markdown(report_id: str, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")

    md_content = ReportService.render_markdown(report)
    filename = f"rakshak_report_{report.id[:8]}.md"

    return Response(
        content=md_content,
        media_type="text/markdown",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )
